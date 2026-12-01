/**
 * Persistenz von Wiedergabesitzungen und ihrem Ereignisprotokoll (Spezifikation 16, 19.4).
 * Gespeichert werden nur Positionsangaben und Ereignisse – nie Anzeigen als „gebucht“.
 */
import { serializeCsv } from '../domain/csv';
import { AppError } from '../domain/errors';
import type { PlaybackEvent, SessionRecord, SessionStatus } from '../domain/types';
import { guardWrite, type BarqDatabase } from '../adapters/persistence/db';

/** Standardanzahl abgeschlossener Sitzungen, die lokal vorgehalten werden. */
export const DEFAULT_MAX_STORED_SESSIONS = 50;

/** Dienst für Sitzungen und Ereignisse. */
export class SessionService {
  /** @param db - Datenbank. */
  constructor(private readonly db: BarqDatabase) {}

  /**
   * Legt eine Sitzung an oder überschreibt sie.
   * @param session - Sitzungskopf.
   * @throws {AppError} `ERR_STORAGE_*`.
   */
  async saveSession(session: SessionRecord): Promise<void> {
    await guardWrite(() => this.db.sessions.put({ ...session }));
  }

  /**
   * Setzt den Status einer Sitzung.
   * @param id - Sitzungs-ID.
   * @param status - neuer Status.
   * @returns `false`, wenn die Sitzung nicht existiert.
   * @throws {AppError} `ERR_STORAGE_*`.
   */
  async setStatus(id: string, status: SessionStatus): Promise<boolean> {
    return guardWrite(async () => (await this.db.sessions.update(id, { status })) === 1);
  }

  /**
   * Hängt Ereignisse an (idempotent über die Ereignis-ID).
   * @param events - Ereignisse der Zustandsmaschine.
   * @throws {AppError} `ERR_STORAGE_*`.
   */
  async appendEvents(events: readonly PlaybackEvent[]): Promise<void> {
    if (events.length === 0) return;
    await guardWrite(() => this.db.events.bulkPut(events.map((e) => ({ ...e }))));
  }

  /** @returns Sitzungen, neueste zuerst. */
  async listSessions(): Promise<SessionRecord[]> {
    return (await this.db.sessions.toArray()).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }

  /** @returns Ereignisse einer Sitzung in zeitlicher Reihenfolge (bei Gleichstand nach Sequenznummer). */
  async listEvents(sessionId: string): Promise<PlaybackEvent[]> {
    const events = await this.db.events.where('sessionId').equals(sessionId).toArray();
    const seq = (id: string): number => Number(id.slice(id.lastIndexOf('-') + 1)) || 0;
    return events.sort((a, b) => a.timestamp.localeCompare(b.timestamp) || seq(a.id) - seq(b.id));
  }

  /**
   * Exportiert das Ereignisprotokoll einer Sitzung als CSV (Formelschutz aktiv; enthält niemals „Kasse gebucht“).
   * @param sessionId - Sitzungs-ID.
   * @returns CSV-Text mit Kopfzeile und chronologischen Ereignissen.
   * @throws {AppError} `ERR_NOT_FOUND`, wenn die Sitzung nicht existiert.
   */
  async exportSessionCsv(sessionId: string): Promise<string> {
    const session = await this.db.sessions.get(sessionId);
    if (!session) throw new AppError('ERR_NOT_FOUND', { details: `Sitzung ${sessionId}`, userMessage: 'Das Sitzungsprotokoll existiert nicht (mehr).' });
    const events = await this.listEvents(sessionId);
    const header = [
      'sessionId',
      'startedAt',
      'mode',
      'status',
      'entryCount',
      'interleaved',
      'displayMs',
      'blankMs',
      'identicalBlankMs',
      'startDelayMs',
      'eventId',
      'timestamp',
      'type',
      'evidence',
      'entryId',
      'detail'
    ];
    const meta = [
      session.id,
      session.startedAt,
      session.mode,
      session.status,
      String(session.entryCount),
      session.interleaved ? 'true' : 'false',
      session.timing ? String(session.timing.displayMs) : '',
      session.timing ? String(session.timing.blankMs) : '',
      session.timing ? String(session.timing.identicalBlankMs) : '',
      session.timing ? String(session.timing.startDelayMs) : ''
    ];
    const rows: string[][] = [header];
    if (events.length === 0) {
      rows.push([...meta, '', '', '', '', '', '']);
    } else {
      for (const ev of events) {
        rows.push([...meta, ev.id, ev.timestamp, ev.type, ev.evidence, ev.entryId ?? '', ev.detail ?? '']);
      }
    }
    return serializeCsv(rows);
  }

  /**
   * Löscht eine einzelne Sitzung samt ihren Ereignissen (atomar).
   * @param sessionId - Sitzungs-ID.
   * @throws {AppError} `ERR_STORAGE_*`.
   */
  async deleteSession(sessionId: string): Promise<void> {
    const db = this.db;
    await guardWrite(() =>
      db.transaction('rw', [db.sessions, db.events], async () => {
        await db.events.where('sessionId').equals(sessionId).delete();
        await db.sessions.delete(sessionId);
      })
    );
  }

  /**
   * Löscht alle nicht laufenden Sitzungsprotokolle samt Ereignissen (atomar).
   * @returns Anzahl gelöschter Sitzungen.
   * @throws {AppError} `ERR_STORAGE_*`.
   */
  async clearSessions(): Promise<number> {
    const db = this.db;
    return guardWrite(() =>
      db.transaction('rw', [db.sessions, db.events], async () => {
        const closed = (await db.sessions.toArray()).filter((s) => s.status !== 'running');
        if (closed.length === 0) return 0;
        const ids = closed.map((s) => s.id);
        await db.events.where('sessionId').anyOf(ids).delete();
        await db.sessions.bulkDelete(ids);
        return ids.length;
      })
    );
  }

  /**
   * Begrenzt die Anzahl gespeicherter abgeschlossener Sitzungen auf die neuesten `keepLatest` Einträge,
   * damit IndexedDB im Dauerbetrieb nicht unbegrenzt wächst. Laufende Sitzungen (`running`) werden nie gelöscht.
   * @param keepLatest - Anzahl zu behaltender abgeschlossener Sitzungen (Standard {@link DEFAULT_MAX_STORED_SESSIONS}).
   * @returns Anzahl gelöschter Altsitzungen.
   * @throws {AppError} `ERR_STORAGE_*`.
   */
  async pruneSessions(keepLatest: number = DEFAULT_MAX_STORED_SESSIONS): Promise<number> {
    const limit = Math.max(0, Math.floor(keepLatest));
    const db = this.db;
    return guardWrite(() =>
      db.transaction('rw', [db.sessions, db.events], async () => {
        const closed = (await db.sessions.toArray())
          .filter((s) => s.status !== 'running')
          .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
        const obsolete = closed.slice(limit).map((s) => s.id);
        if (obsolete.length === 0) return 0;
        await db.events.where('sessionId').anyOf(obsolete).delete();
        await db.sessions.bulkDelete(obsolete);
        return obsolete.length;
      })
    );
  }
}
