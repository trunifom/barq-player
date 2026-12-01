/**
 * Reine Fachlogik zur Erkennung von GS1 Application Identifiers (AI) in Code 128 / QR-Code
 * sowie internen gewichts-/preisvariablen Nummernkreisen (RCN-Präfixe 20–29 bei EAN-13, Spezifikation Kap. 6.6).
 *
 * Grundsatz (AGENTS.md Regel 3): Der gespeicherte Code-Wert wird NIEMALS verändert. Dieses Modul liefert
 * ausschließlich strukturierte Hinweise und optionale Vorschläge für Zusatzangaben (Ablaufdatum, Charge/Seriennummer).
 */
import { isValidGtin } from './checksum';
import { isValidDateString } from './expiry';
import type { ItemMeta } from './item-meta';
import type { Symbology } from './types';

/** Hinweis zu einem internen EAN-13-Nummernkreis (Präfix 20–29). */
export interface RcnNotice {
  kind: 'rcn';
  /** Zweistelliges Präfix (`20` bis `29`). */
  prefix: string;
  /** Verständlicher Hinweis für die Oberfläche. */
  summary: string;
}

/** Erkannte GS1 Application Identifiers aus einem Code 128 oder QR-Code. */
export interface Gs1AiNotice {
  kind: 'gs1-ai';
  /** GTIN-14 aus AI `(01)` (als 14-stelliger String inkl. führender Nullen). */
  gtin?: string;
  /** Ablauf-/Mindesthaltbarkeitsdatum im ISO-Format `JJJJ-MM-TT` aus AI `(17)` bzw. `(15)`. */
  expiresAt?: string;
  /** Chargen-/Losnummer aus AI `(10)`. */
  batch?: string;
  /** Seriennummer aus AI `(21)`. */
  serial?: string;
  /** Kompakte deutsche Zusammenfassung der erkannten Felder. */
  summary: string;
  /** Optionale Vorschläge zur Übernahme in die Zusatzangaben eines Eintrags. */
  suggestedMeta: ItemMeta;
}

/** Ergebnis der GS1-/Nummernkreis-Analyse. */
export type Gs1Analysis = RcnNotice | Gs1AiNotice;

/** GS1-Trennzeichen (ASCII 29, Group Separator / FNC1). */
const GS = '\u001d';

/**
 * Wandelt ein sechsstelliges GS1-Datum (`YYMMDD`) gemäß GS1 General Specifications um.
 * `DD = 00` bedeutet den letzten Kalendertag des Monats.
 */
function parseGs1Date(yymmdd: string): string | undefined {
  if (!/^\d{6}$/.test(yymmdd)) return undefined;
  const yy = Number(yymmdd.slice(0, 2));
  const mm = Number(yymmdd.slice(2, 4));
  const dd = Number(yymmdd.slice(4, 6));
  if (mm < 1 || mm > 12) return undefined;
  const year = yy <= 50 ? 2000 + yy : 1900 + yy;
  const monthStr = String(mm).padStart(2, '0');
  if (dd === 0) {
    // Letzter Tag des Monats (Tag 0 des Folgemonats in UTC)
    const lastDay = new Date(Date.UTC(year, mm, 0)).getUTCDate();
    return `${year}-${monthStr}-${String(lastDay).padStart(2, '0')}`;
  }
  const iso = `${year}-${monthStr}-${String(dd).padStart(2, '0')}`;
  return isValidDateString(iso) ? iso : undefined;
}

/** Prüft eine 14-stellige GTIN nach GS1 Modulo-10 (gleiche Gewichtung 3-1 von rechts wie EAN-8/UPC-A). */
function isValidGtin14(digits: string): boolean {
  if (!/^\d{14}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 13; i++) {
    const d = Number(digits[12 - i]);
    sum += i % 2 === 0 ? d * 3 : d;
  }
  const check = (10 - (sum % 10)) % 10;
  return check === Number(digits[13]);
}

interface ParsedFields {
  gtin?: string;
  expiresAt?: string;
  batch?: string;
  serial?: string;
}

/** Liest geklammerte GS1-Darstellung wie `(01)04006381333931(17)271231(10)LOT1`. */
function parseBracketedGs1(raw: string): ParsedFields | null {
  const cleaned = raw.replace(/^(\]C1|\]Q3|\]d2)/, '').trim();
  if (!cleaned.startsWith('(')) return null;
  const tokens = [...cleaned.matchAll(/\((\d{2,4})\)([^()]*)/g)];
  if (tokens.length === 0) return null;
  // Sicherstellen, dass der gesamte String lückenlos aus (AI)Wert-Paaren besteht
  const reconstructed = tokens.map((m) => m[0]).join('');
  if (reconstructed !== cleaned) return null;

  const out: ParsedFields = {};
  let recognized = 0;
  for (const m of tokens) {
    const ai = m[1] ?? '';
    const val = (m[2] ?? '').replaceAll(GS, '').trim();
    if (ai === '01') {
      if (!isValidGtin14(val)) return null;
      out.gtin = val;
      recognized++;
    } else if (ai === '17' || ai === '15') {
      const date = parseGs1Date(val);
      if (!date) return null;
      if (ai === '17' || out.expiresAt === undefined) out.expiresAt = date;
      recognized++;
    } else if (ai === '10') {
      if (val === '' || val.length > 20) return null;
      out.batch = val;
      recognized++;
    } else if (ai === '21') {
      if (val === '' || val.length > 20) return null;
      out.serial = val;
      recognized++;
    }
  }
  return recognized > 0 ? out : null;
}

/** Liest ungeklammerte FNC1-/GS-Rohstrings wie `]C101040063813339311727123110ABC`. */
function parseRawFnc1Gs1(raw: string): ParsedFields | null {
  const hasSymbologyPrefix = /^(\]C1|\]Q3|\]d2)/.test(raw);
  const hasGs = raw.includes(GS);
  let rest = raw.replace(/^(\]C1|\]Q3|\]d2)/, '');
  if (rest.startsWith(GS)) rest = rest.slice(1);
  // Ohne Symbologie-Präfix/GS nur dann als GS1 werten, wenn es mit AI 01 + mindestens einem weiteren festen AI beginnt
  if (!hasSymbologyPrefix && !hasGs && !/^01\d{14}(17|15|10|21)/.test(rest)) return null;

  const out: ParsedFields = {};
  let pos = 0;
  let count = 0;
  while (pos < rest.length) {
    if (rest[pos] === GS) {
      pos++;
      continue;
    }
    const ai2 = rest.slice(pos, pos + 2);
    if (ai2 === '01') {
      const gtin = rest.slice(pos + 2, pos + 16);
      if (!isValidGtin14(gtin)) return null;
      out.gtin = gtin;
      pos += 16;
      count++;
    } else if (ai2 === '17' || ai2 === '15') {
      const date = parseGs1Date(rest.slice(pos + 2, pos + 8));
      if (!date) return null;
      if (ai2 === '17' || out.expiresAt === undefined) out.expiresAt = date;
      pos += 8;
      count++;
    } else if (ai2 === '11' || ai2 === '13') {
      // Herstellungs-/Packdatum (6 Ziffern feste Länge): überspringen, falls gültig
      if (!parseGs1Date(rest.slice(pos + 2, pos + 8))) return null;
      pos += 8;
    } else if (ai2 === '10' || ai2 === '21') {
      const start = pos + 2;
      const gsIdx = rest.indexOf(GS, start);
      const end = gsIdx >= 0 ? gsIdx : rest.length;
      const val = rest.slice(start, end);
      if (val === '' || val.length > 20) return null;
      if (ai2 === '10') out.batch = val;
      else out.serial = val;
      pos = gsIdx >= 0 ? gsIdx + 1 : end;
      count++;
    } else {
      return null;
    }
  }
  return count > 0 ? out : null;
}

/**
 * Untersucht einen Barcode-Wert auf interne Nummernkreise (EAN-13 Präfix 20–29) oder GS1 Application Identifiers.
 * @param value - unveränderter Barcode-Wert.
 * @param symbology - Symbologie des Eintrags.
 * @returns Analyseergebnis oder `null`, wenn kein besonderes GS1-/RCN-Muster vorliegt.
 */
export function inspectGs1Content(value: string, symbology: Symbology): Gs1Analysis | null {
  if (symbology === 'EAN13') {
    if (/^2[0-9]\d{11}$/.test(value) && isValidGtin(value, 'EAN13')) {
      const prefix = value.slice(0, 2);
      return {
        kind: 'rcn',
        prefix,
        summary: `Interner Nummernkreis (Präfix ${prefix}): Stellen können kassenabhängig Gewicht oder Preis codieren.`
      };
    }
    return null;
  }
  if (symbology !== 'Code128' && symbology !== 'QRCode') return null;

  const fields = parseBracketedGs1(value) ?? parseRawFnc1Gs1(value);
  if (!fields) return null;

  const parts: string[] = [];
  if (fields.gtin !== undefined) parts.push(`GTIN ${fields.gtin}`);
  if (fields.expiresAt !== undefined) {
    const [y, m, d] = fields.expiresAt.split('-');
    parts.push(`MHD ${d}.${m}.${y}`);
  }
  if (fields.batch !== undefined) parts.push(`Charge ${fields.batch}`);
  if (fields.serial !== undefined) parts.push(`SN ${fields.serial}`);

  const noteParts = [
    fields.gtin !== undefined ? `GTIN: ${fields.gtin}` : '',
    fields.batch !== undefined ? `Charge: ${fields.batch}` : '',
    fields.serial !== undefined ? `SN: ${fields.serial}` : ''
  ].filter((s) => s !== '');

  const suggestedMeta: ItemMeta = {
    ...(fields.expiresAt === undefined ? {} : { expiresAt: fields.expiresAt }),
    ...(noteParts.length === 0 ? {} : { note: noteParts.join(' · ') })
  };

  return {
    kind: 'gs1-ai',
    ...(fields.gtin === undefined ? {} : { gtin: fields.gtin }),
    ...(fields.expiresAt === undefined ? {} : { expiresAt: fields.expiresAt }),
    ...(fields.batch === undefined ? {} : { batch: fields.batch }),
    ...(fields.serial === undefined ? {} : { serial: fields.serial }),
    summary: `GS1 erkannt: ${parts.join(' · ')}`,
    suggestedMeta
  };
}
