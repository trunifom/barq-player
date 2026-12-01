import { describe, expect, it } from 'vitest';
import { inspectGs1Content } from '../../src/domain/gs1-ai';

describe('inspectGs1Content – interne EAN-13-Nummernkreise (Präfix 20–29)', () => {
  it('erkennt gültige EAN-13 mit Präfix 20–29 als internen Nummernkreis (RCN)', () => {
    // 206370102800 -> Prüfziffer 9 (Beispiel aus Spezifikation Kap. 6)
    const info = inspectGs1Content('2063701028009', 'EAN13');
    expect(info).toEqual({
      kind: 'rcn',
      prefix: '20',
      summary: 'Interner Nummernkreis (Präfix 20): Stellen können kassenabhängig Gewicht oder Preis codieren.'
    });
  });

  it('ignoriert reguläre Handels-EAN-13 sowie ungültige Prüfziffern', () => {
    expect(inspectGs1Content('4006381333931', 'EAN13')).toBeNull();
    expect(inspectGs1Content('2063701028000', 'EAN13')).toBeNull();
    expect(inspectGs1Content('12345670', 'EAN8')).toBeNull();
  });
});

describe('inspectGs1Content – GS1 Application Identifiers (Code 128 / QR)', () => {
  it('liest geklammerte GS1-Strings inkl. GTIN-14 (führende Null bleibt erhalten), MHD (17), Charge (10) und Seriennummer (21)', () => {
    // 04006381333931: 0 + EAN-13 4006381333931 (gültige GTIN-14)
    const raw = '(01)04006381333931(17)271231(10)CH-42(21)SN-007';
    const info = inspectGs1Content(raw, 'Code128');
    expect(info).toEqual({
      kind: 'gs1-ai',
      gtin: '04006381333931',
      expiresAt: '2027-12-31',
      batch: 'CH-42',
      serial: 'SN-007',
      summary: 'GS1 erkannt: GTIN 04006381333931 · MHD 31.12.2027 · Charge CH-42 · SN SN-007',
      suggestedMeta: {
        expiresAt: '2027-12-31',
        note: 'GTIN: 04006381333931 · Charge: CH-42 · SN: SN-007'
      }
    });
  });

  it('behandelt Tag 00 in AI (17) normgerecht als letzten Tag des Monats (inkl. Schaltjahr)', () => {
    const leap = inspectGs1Content('(17)280200', 'Code128');
    expect(leap).toMatchObject({ kind: 'gs1-ai', expiresAt: '2028-02-29' });
    const nonLeap = inspectGs1Content('(17)270200', 'Code128');
    expect(nonLeap).toMatchObject({ kind: 'gs1-ai', expiresAt: '2027-02-28' });
  });

  it('liest ungeklammerte FNC1-/Group-Separator-Strings aus Scannern', () => {
    const raw = ']C101040063813339311726113010LOS-A\u001d21SER-9';
    const info = inspectGs1Content(raw, 'Code128');
    expect(info).toMatchObject({
      kind: 'gs1-ai',
      gtin: '04006381333931',
      expiresAt: '2026-11-30',
      batch: 'LOS-A',
      serial: 'SER-9'
    });
  });

  it('lehnt falsche GTIN-14-Prüfziffern, ungültige Kalenderdaten und normalen Freitext ab', () => {
    expect(inspectGs1Content('(01)04006381333930(17)271231', 'Code128')).toBeNull();
    expect(inspectGs1Content('(17)271301', 'Code128')).toBeNull();
    expect(inspectGs1Content('(17)270231', 'Code128')).toBeNull();
    expect(inspectGs1Content('LAGERPLATZ-A-12', 'Code128')).toBeNull();
    expect(inspectGs1Content('Hallo (Welt)', 'QRCode')).toBeNull();
  });
});
