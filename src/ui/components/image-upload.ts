/**
 * Hilfsfunktionen für optionale Produkt-/Aktionsbilder:
 * - Lokales Verkleinern und Komprimieren auf dem Gerät (kein Upload ins Internet).
 * - Großansicht als modaler Dialog („AH, DAS WAR DIESES PRODUKT“).
 */
import { AppError } from '../../domain/errors';
import { META_LIMITS } from '../../domain/item-meta';
import type { BarcodeItem } from '../../domain/types';
import { openDialog } from './dialog';
import { h } from './dom';

const MAX_DIMENSION = 800;
const MAX_RAW_BYTES = 20 * 1024 * 1024;

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new AppError('ERR_SYNTAX_INVALID', { details: 'Bild konnte nicht dekodiert werden', userMessage: 'Das gewählte Bild konnte nicht gelesen werden.' }));
    img.src = url;
  });
}

function encodeCanvas(canvas: HTMLCanvasElement): string {
  for (const mime of ['image/webp', 'image/jpeg'] as const) {
    for (const quality of [0.8, 0.65, 0.5]) {
      const dataUrl = canvas.toDataURL(mime, quality);
      if (dataUrl.startsWith(`data:${mime};base64,`) && dataUrl.length <= META_LIMITS.image) {
        return dataUrl;
      }
    }
  }
  const fallback = canvas.toDataURL('image/jpeg', 0.4);
  if (fallback.length <= META_LIMITS.image) return fallback;
  throw new AppError('ERR_SYNTAX_INVALID', {
    details: 'Bild nach Komprimierung zu groß',
    userMessage: 'Das Bild ist auch nach der Verkleinerung noch zu groß.'
  });
}

/**
 * Liest eine Bilddatei lokal ein, verkleinert sie auf höchstens 800 px Kantenlänge
 * und liefert eine kompakte Data-URL (`image/webp` oder `image/jpeg`).
 */
export async function readAndCompressImage(file: File): Promise<string> {
  if (file.type && !file.type.startsWith('image/')) {
    throw new AppError('ERR_SYNTAX_INVALID', { details: `Falscher Dateityp: ${file.type}`, userMessage: 'Bitte eine Bilddatei wählen (z. B. JPG, PNG, WebP).' });
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new AppError('ERR_SYNTAX_INVALID', { details: `Datei zu groß: ${file.size}`, userMessage: 'Die Bilddatei ist größer als 20 MB.' });
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const w = img.naturalWidth || img.width;
    const hPx = img.naturalHeight || img.height;
    if (w <= 0 || hPx <= 0) {
      throw new AppError('ERR_SYNTAX_INVALID', { details: 'Bildgröße 0', userMessage: 'Das Bild hat keine gültigen Abmessungen.' });
    }
    const scale = Math.min(1, MAX_DIMENSION / Math.max(w, hPx));
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(hPx * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new AppError('ERR_UNKNOWN', { details: 'Kein 2D-Canvas-Kontext', userMessage: 'Bildverarbeitung wird von diesem Browser nicht unterstützt.' });
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return encodeCanvas(canvas);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Zeigt das gespeicherte Produktbild groß in einem Dialog an.
 */
export function openImagePreviewDialog(item: Pick<BarcodeItem, 'image' | 'label' | 'value' | 'category' | 'manufacturer' | 'store'>): Promise<void> {
  if (!item.image) return Promise.resolve();
  return openDialog<void>((close, titleId) => {
    const closeBtn = h('button', { type: 'button', class: 'btn btn--primary', id: 'img-preview-close', onclick: () => close() }, 'Schließen');
    const meta = [item.category, item.manufacturer, item.store].filter((s): s is string => Boolean(s)).join(' · ');
    const dialog = h(
      'div',
      { class: 'dialog dialog--form image-preview', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId },
      h('h2', { id: titleId }, item.label ?? 'Produktbild'),
      h('div', { class: 'image-preview__wrap' }, h('img', { src: item.image, alt: item.label ? `Bild: ${item.label}` : 'Produktbild', class: 'image-preview__img' })),
      meta ? h('p', { class: 'hint' }, meta) : null,
      h('p', { class: 'code-preview__value' }, h('code', { class: 'value' }, item.value)),
      h('div', { class: 'dialog__actions' }, closeBtn)
    );
    return { dialog, focus: closeBtn, cancelValue: undefined };
  });
}
