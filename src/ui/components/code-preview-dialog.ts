/**
 * Einzelcode-Vollbildvorschau: zeigt einen gespeicherten Barcode oder QR-Code einzeln normgerecht groß an
 * (reines `#000000` auf `#FFFFFF`, `shape-rendering="crispEdges"`, volle Ruhezonen, ohne Überblendung).
 *
 * Sicherheitsregel (AGENTS.md Regel 6): Auch die Einzelanzeige kennzeichnet unmissverständlich, dass das bloße
 * Anzeigen niemals eine bestätigte Kassenbuchung bedeutet.
 */
import { renderSymbol } from '../../adapters/renderer/barcode-renderer';
import { AppError } from '../../domain/errors';
import { SYMBOLOGY_UI_LABELS } from '../../domain/symbology';
import type { BarcodeItem } from '../../domain/types';
import type { AppContext } from '../../app/container';
import { openDialog } from './dialog';
import { h, svgElement } from './dom';

/**
 * Öffnet einen modalen Dialog mit der normgerechten Großdarstellung eines einzelnen Eintrags.
 * @param ctx - App-Kontext (Display-Maße).
 * @param item - anzuzeigender Eintrag.
 */
export function openCodePreviewDialog(ctx: AppContext, item: BarcodeItem): Promise<void> {
  return openDialog<void>((close, titleId) => {
    const m = ctx.displayMetrics();
    const viewport = {
      width: Math.max(120, Math.min(m.width - 56, 560)),
      height: Math.max(120, Math.min(m.height - 240, 420))
    };
    const stage = h('div', { class: 'preview barcode-stage code-preview__stage', id: 'code-preview-stage' });
    let fitHint: HTMLElement | null = null;
    let errorEl: HTMLElement | null = null;

    try {
      const rendered = renderSymbol({
        symbology: item.symbology,
        value: item.value,
        viewport,
        devicePixelRatio: m.devicePixelRatio
      });
      stage.appendChild(svgElement(rendered.svg));
      if (!rendered.fits) {
        fitHint = h('p', { class: 'field__error', role: 'status' }, 'Hinweis: Dieses Symbol ist für die aktuelle Fenstergröße sehr breit. Drehen Sie das Gerät ins Querformat.');
      }
    } catch (error: unknown) {
      errorEl = h('p', { class: 'field__error', role: 'alert' }, error instanceof AppError ? error.userMessage : 'Der Code kann nicht dargestellt werden.');
    }

    const closeBtn = h('button', { type: 'button', class: 'btn btn--primary', id: 'code-preview-close', onclick: () => close() }, 'Schließen');
    const dialog = h(
      'div',
      { class: 'dialog dialog--form code-preview', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId },
      h('h2', { id: titleId }, item.label ? `${item.label} (${SYMBOLOGY_UI_LABELS[item.symbology]})` : SYMBOLOGY_UI_LABELS[item.symbology]),
      stage,
      errorEl,
      fitHint,
      h('p', { class: 'code-preview__value' }, h('code', { class: 'value' }, item.value)),
      h('p', { class: 'hint' }, 'Einzelanzeige – das Anzeigen bestätigt keine Kassenbuchung.'),
      h('div', { class: 'dialog__actions' }, closeBtn)
    );
    return { dialog, focus: closeBtn, cancelValue: undefined };
  });
}
