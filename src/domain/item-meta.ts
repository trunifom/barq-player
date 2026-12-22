/**
 * Zusatzangaben eines Codes: Wort (Bezeichnung), Nutzen, Satz (Notiz), Tags und Ablaufdatum.
 *
 * Alle Angaben sind optional. Die Prüfung ist streng, aber verständlich: zu lange Texte oder ein ungültiges
 * Datum werden mit einer klaren Meldung abgelehnt, nie stillschweigend gekürzt oder korrigiert.
 */
import { AppError } from './errors';
import { formatDateDe, matchesDateRange, parseDateInput, validityInfo } from './expiry';

/** Grenzen der Zusatzangaben. */
export const META_LIMITS = Object.freeze({
  /** Wort / Bezeichnung. */
  label: 100,
  /** Nutzen / Verwendungszweck. */
  purpose: 100,
  /** Satz / Notiz. */
  note: 500,
  /** Produktkategorie. */
  category: 80,
  /** Hersteller / Marke. */
  manufacturer: 80,
  /** Geschäft / Filiale / Ort. */
  store: 80,
  /** Länge eines einzelnen Tags. */
  tag: 30,
  /** Anzahl Tags je Code. */
  tags: 10,
  /** Maximale Größe eines Produktbildes (Base64-Data-URL in Zeichen). */
  image: 400_000
});

const IMAGE_DATA_URL = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;

/** Normalisierte Zusatzangaben (nur gesetzte Felder sind vorhanden). */
export interface ItemMeta {
  label?: string;
  purpose?: string;
  note?: string;
  tags?: string[];
  category?: string;
  manufacturer?: string;
  store?: string;
  /** Gültig ab `JJJJ-MM-TT`. */
  validFrom?: string;
  /** Ablaufdatum `JJJJ-MM-TT`. */
  expiresAt?: string;
  /** Produktbild als komprimierte Data-URL. */
  image?: string;
}

/** Rohe Eingabe der Zusatzangaben (z. B. aus Formularen oder Dateien). */
export interface ItemMetaInput {
  label?: string | undefined;
  purpose?: string | undefined;
  note?: string | undefined;
  /** Liste oder Text mit Trennzeichen `,` `;` `|` bzw. Zeilenumbruch. */
  tags?: readonly string[] | string | undefined;
  category?: string | undefined;
  manufacturer?: string | undefined;
  store?: string | undefined;
  /** Startdatum in `JJJJ-MM-TT` oder `TT.MM.JJJJ`; leer = sofort gültig. */
  validFrom?: string | undefined;
  /** Datum in `JJJJ-MM-TT` oder `TT.MM.JJJJ`; leer = kein Ablaufdatum. */
  expiresAt?: string | undefined;
  /** Produktbild als Data-URL (`data:image/...;base64,...`). */
  image?: string | undefined;
}

function bad(message: string): AppError {
  return new AppError('ERR_SYNTAX_INVALID', { details: message, userMessage: message });
}

/**
 * Zerlegt einen Tag-Text in einzelne Tags (Trennzeichen `,` `;` `|` Zeilenumbruch; führendes `#` entfällt;
 * Duplikate ohne Rücksicht auf Groß-/Kleinschreibung entfallen, die erste Schreibweise gewinnt).
 * @param text - Eingabetext.
 * @returns bereinigte Tags in Eingabereihenfolge.
 */
export function parseTags(text: string): string[] {
  return dedupeTags(text.split(/[,;|\n\r]+/));
}

function dedupeTags(parts: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of parts) {
    const tag = raw.trim().replace(/^#+/, '').trim().replace(/\s+/g, ' ');
    if (tag === '') continue;
    const key = tag.toLocaleLowerCase('de');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
  }
  return out;
}

function cleanText(value: string | undefined, max: number, name: string): string | undefined {
  if (value === undefined) return undefined;
  const t = value.trim();
  if (t === '') return undefined;
  if (t.length > max) throw bad(`${name}: höchstens ${max} Zeichen erlaubt (aktuell ${t.length}).`);
  return t;
}

function cleanImage(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const t = value.trim();
  if (t === '') return undefined;
  if (t.length > META_LIMITS.image) {
    throw bad(`Bild ist zu groß (höchstens ${Math.round(META_LIMITS.image / 1000)} KB als Data-URL erlaubt).`);
  }
  if (!IMAGE_DATA_URL.test(t)) {
    throw bad('Ungültiges Bildformat. Erlaubt sind JPEG, PNG, WebP oder GIF.');
  }
  return t;
}

/**
 * Prüft und normalisiert Zusatzangaben.
 * @param input - Rohdaten; leere Texte bedeuten „nicht gesetzt“.
 * @returns normalisierte Angaben (nur gesetzte Felder).
 * @throws {AppError} `ERR_SYNTAX_INVALID` mit verständlicher Meldung bei zu langen Texten, zu vielen/zu langen Tags
 * oder ungültigem Datum.
 */
export function normalizeItemMeta(input: ItemMetaInput): ItemMeta {
  const label = cleanText(input.label, META_LIMITS.label, 'Wort');
  const purpose = cleanText(input.purpose, META_LIMITS.purpose, 'Nutzen');
  const note = cleanText(input.note, META_LIMITS.note, 'Satz');
  const category = cleanText(input.category, META_LIMITS.category, 'Kategorie');
  const manufacturer = cleanText(input.manufacturer, META_LIMITS.manufacturer, 'Hersteller');
  const store = cleanText(input.store, META_LIMITS.store, 'Geschäft');
  const tags = input.tags === undefined ? [] : typeof input.tags === 'string' ? parseTags(input.tags) : dedupeTags(input.tags);
  if (tags.length > META_LIMITS.tags) throw bad(`Tags: höchstens ${META_LIMITS.tags} Tags je Code erlaubt (aktuell ${tags.length}).`);
  const longTag = tags.find((t) => t.length > META_LIMITS.tag);
  if (longTag !== undefined) throw bad(`Tag „${longTag.slice(0, 20)}…“ ist zu lang (höchstens ${META_LIMITS.tag} Zeichen).`);

  let validFrom: string | undefined;
  const rawFrom = input.validFrom?.trim() ?? '';
  if (rawFrom !== '') {
    const iso = parseDateInput(rawFrom);
    if (iso === null) throw bad(`Startdatum „${rawFrom.slice(0, 20)}“ ist ungültig. Bitte Tag.Monat.Jahr (z. B. 01.12.2026) verwenden.`);
    validFrom = iso;
  }

  let expiresAt: string | undefined;
  const rawDate = input.expiresAt?.trim() ?? '';
  if (rawDate !== '') {
    const iso = parseDateInput(rawDate);
    if (iso === null) throw bad(`Ablaufdatum „${rawDate.slice(0, 20)}“ ist ungültig. Bitte Tag.Monat.Jahr (z. B. 31.12.2026) verwenden.`);
    expiresAt = iso;
  }

  if (validFrom !== undefined && expiresAt !== undefined && validFrom > expiresAt) {
    throw bad('Das Startdatum („Gültig ab“) darf nicht nach dem Ablaufdatum liegen.');
  }

  const image = cleanImage(input.image);

  return {
    ...(label === undefined ? {} : { label }),
    ...(purpose === undefined ? {} : { purpose }),
    ...(note === undefined ? {} : { note }),
    ...(tags.length === 0 ? {} : { tags }),
    ...(category === undefined ? {} : { category }),
    ...(manufacturer === undefined ? {} : { manufacturer }),
    ...(store === undefined ? {} : { store }),
    ...(validFrom === undefined ? {} : { validFrom }),
    ...(expiresAt === undefined ? {} : { expiresAt }),
    ...(image === undefined ? {} : { image })
  };
}

/**
 * Füllt in `base` nur fehlende Angaben aus `extra` auf (vorhandene Angaben bleiben unverändert).
 * @param base - bestehende Angaben.
 * @param extra - ergänzende Angaben.
 * @returns zusammengeführte Angaben; Tags werden vereinigt.
 */
export function fillMissingMeta(base: ItemMeta, extra: ItemMeta): ItemMeta {
  const tags = dedupeTags([...(base.tags ?? []), ...(extra.tags ?? [])]).slice(0, META_LIMITS.tags);
  const label = base.label ?? extra.label;
  const purpose = base.purpose ?? extra.purpose;
  const note = base.note ?? extra.note;
  const category = base.category ?? extra.category;
  const manufacturer = base.manufacturer ?? extra.manufacturer;
  const store = base.store ?? extra.store;
  const validFrom = base.validFrom ?? extra.validFrom;
  const expiresAt = base.expiresAt ?? extra.expiresAt;
  const image = base.image ?? extra.image;
  return {
    ...(label === undefined ? {} : { label }),
    ...(purpose === undefined ? {} : { purpose }),
    ...(note === undefined ? {} : { note }),
    ...(tags.length === 0 ? {} : { tags }),
    ...(category === undefined ? {} : { category }),
    ...(manufacturer === undefined ? {} : { manufacturer }),
    ...(store === undefined ? {} : { store }),
    ...(validFrom === undefined ? {} : { validFrom }),
    ...(expiresAt === undefined ? {} : { expiresAt }),
    ...(image === undefined ? {} : { image })
  };
}

/**
 * Prüft, ob ein Eintrag zu einem Suchtext passt (Wert, Wort, Nutzen, Satz, Kategorie, Hersteller, Geschäft, Tags, Daten; ohne Groß-/Kleinschreibung).
 * @param item - Eintrag mit Zusatzangaben.
 * @param query - Suchtext (leer = alles).
 * @returns `true` bei Treffer.
 */
export function matchesQuery(item: ItemMeta & { value: string }, query: string): boolean {
  const q = query.trim().toLocaleLowerCase('de');
  if (q === '') return true;
  const hay = [
    item.value,
    item.label,
    item.purpose,
    item.note,
    item.category,
    item.manufacturer,
    item.store,
    item.validFrom,
    item.validFrom ? formatDateDe(item.validFrom) : undefined,
    item.expiresAt,
    item.expiresAt ? formatDateDe(item.expiresAt) : undefined,
    ...(item.tags ?? [])
  ]
    .filter((s): s is string => typeof s === 'string')
    .join('\n')
    .toLocaleLowerCase('de');
  return hay.includes(q);
}

/**
 * Sammelt alle verwendeten Tags (eindeutig, alphabetisch).
 * @param items - Einträge.
 * @returns sortierte Tag-Liste.
 */
export function collectTags(items: readonly ItemMeta[]): string[] {
  return dedupeTags(items.flatMap((i) => i.tags ?? [])).sort((a, b) => a.localeCompare(b, 'de'));
}

/**
 * Sammelt eindeutige, sortierte Werte eines Textfeldes (z. B. `category`, `manufacturer`, `store`).
 */
export function collectFieldValues(items: readonly ItemMeta[], field: 'category' | 'manufacturer' | 'store'): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const val = item[field]?.trim();
    if (!val) continue;
    const key = val.toLocaleLowerCase('de');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(val);
  }
  return out.sort((a, b) => a.localeCompare(b, 'de'));
}

/** Filterkriterien für Sammlungen und Player-Auswahl. */
export interface ItemFilter {
  query?: string;
  tag?: string;
  category?: string;
  manufacturer?: string;
  store?: string;
  validity?: 'all' | 'valid' | 'not-yet' | 'soon' | 'expired';
  dateFrom?: string;
  dateTo?: string;
  hasImage?: boolean;
}

/**
 * Prüft, ob ein Eintrag alle angegebenen Filterkriterien erfüllt.
 */
export function matchesItemFilter(item: ItemMeta & { value: string }, filter: ItemFilter, today: string): boolean {
  if (filter.query && !matchesQuery(item, filter.query)) return false;
  if (filter.tag && !(item.tags ?? []).some((t) => t.toLocaleLowerCase('de') === filter.tag!.toLocaleLowerCase('de'))) return false;
  if (filter.category && (item.category ?? '').toLocaleLowerCase('de') !== filter.category.toLocaleLowerCase('de')) return false;
  if (filter.manufacturer && (item.manufacturer ?? '').toLocaleLowerCase('de') !== filter.manufacturer.toLocaleLowerCase('de')) return false;
  if (filter.store && (item.store ?? '').toLocaleLowerCase('de') !== filter.store.toLocaleLowerCase('de')) return false;
  if (filter.hasImage && !item.image) return false;
  if (filter.dateFrom || filter.dateTo) {
    if (!matchesDateRange(item, filter.dateFrom ?? '', filter.dateTo ?? '')) return false;
  }
  if (filter.validity && filter.validity !== 'all') {
    const info = validityInfo(item.validFrom, item.expiresAt, today);
    if (filter.validity === 'valid') {
      if (info.state === 'expired' || info.state === 'not-yet') return false;
    } else if (info.state !== filter.validity) {
      return false;
    }
  }
  return true;
}

