import { describe, expect, it } from 'vitest';
import {
  ALL_SYMBOLOGIES,
  SEQUENCE_SYMBOLOGIES,
  SYMBOLOGY_SHORT_LABELS,
  SYMBOLOGY_UI_LABELS
} from '../../src/domain/symbology';

describe('Symbologie-Metadaten', () => {
  it('enthält alle fünf unterstützten Symbologien eingefroren und eindeutig', () => {
    expect(Object.isFrozen(ALL_SYMBOLOGIES)).toBe(true);
    expect(ALL_SYMBOLOGIES).toEqual(['EAN13', 'EAN8', 'QRCode', 'Code128', 'UPCA']);
    expect(new Set(ALL_SYMBOLOGIES).size).toBe(5);
  });

  it('enthält die vier Sequenz-Symbologien eingefroren als Teilmenge', () => {
    expect(Object.isFrozen(SEQUENCE_SYMBOLOGIES)).toBe(true);
    expect(SEQUENCE_SYMBOLOGIES).toEqual(['EAN13', 'EAN8', 'QRCode', 'Code128']);
    for (const s of SEQUENCE_SYMBOLOGIES) {
      expect(ALL_SYMBOLOGIES).toContain(s);
    }
  });

  it('definiert nichtleere UI- und Kurzbezeichnungen für jede Symbologie', () => {
    expect(Object.isFrozen(SYMBOLOGY_UI_LABELS)).toBe(true);
    expect(Object.isFrozen(SYMBOLOGY_SHORT_LABELS)).toBe(true);
    for (const s of ALL_SYMBOLOGIES) {
      expect(SYMBOLOGY_UI_LABELS[s].length).toBeGreaterThan(0);
      expect(SYMBOLOGY_SHORT_LABELS[s].length).toBeGreaterThan(0);
    }
    expect(SYMBOLOGY_UI_LABELS.QRCode).toBe('QR-Code (Text)');
    expect(SYMBOLOGY_SHORT_LABELS.QRCode).toBe('QR-Code');
  });
});
