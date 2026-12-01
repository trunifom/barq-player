/**
 * Zentrale Metadaten und Anzeigebezeichnungen aller unterstützten Symbologien (rein, ohne UI-Abhängigkeit).
 *
 * Verhindert Duplikate und Querverweise zwischen UI-Komponenten und Screens.
 */
import type { SequenceSymbology, Symbology } from './types';

/** Alle unterstützten Symbologien in fester Anzeigereihenfolge. */
export const ALL_SYMBOLOGIES: readonly Symbology[] = Object.freeze(['EAN13', 'EAN8', 'QRCode', 'Code128', 'UPCA']);

/** Alle in Zahlenreihen/Schablonen unterstützten Symbologien. */
export const SEQUENCE_SYMBOLOGIES: readonly SequenceSymbology[] = Object.freeze(['EAN13', 'EAN8', 'QRCode', 'Code128']);

/** Ausführliche deutsche Bezeichnungen für Auswahlfelder und Listen in der Oberfläche. */
export const SYMBOLOGY_UI_LABELS: Readonly<Record<Symbology, string>> = Object.freeze({
  EAN13: 'EAN-13',
  EAN8: 'EAN-8',
  QRCode: 'QR-Code (Text)',
  Code128: 'Code 128',
  UPCA: 'UPC-A'
});

/** Kompakte deutsche Bezeichnungen für Barrierefreiheits-Attribute (`aria-label`) und Fehlermeldungen. */
export const SYMBOLOGY_SHORT_LABELS: Readonly<Record<Symbology, string>> = Object.freeze({
  EAN13: 'EAN-13',
  EAN8: 'EAN-8',
  QRCode: 'QR-Code',
  Code128: 'Code 128',
  UPCA: 'UPC-A'
});
