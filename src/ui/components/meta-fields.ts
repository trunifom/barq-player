/**
 * Eingabefelder für die Zusatzangaben eines Codes (Wort, Kategorie, Hersteller, Geschäft, Nutzen, Satz, Tags, Gültigkeitszeitraum, Bild).
 * Wird im Detaildialog und bei der Erfassung (gemeinsame Angaben für mehrere Codes) verwendet.
 */
import { AppError } from '../../domain/errors';
import { META_LIMITS, type ItemMeta, type ItemMetaInput } from '../../domain/item-meta';
import { h, setChildren } from './dom';
import { readAndCompressImage } from './image-upload';

/** Optionale Vorschlagslisten für Autovervollständigung. */
export interface MetaSuggestions {
  categories?: readonly string[];
  manufacturers?: readonly string[];
  stores?: readonly string[];
}

/** Felder samt Auslesefunktion. */
export interface MetaFields {
  element: HTMLElement;
  /** Das erste Feld (für den Starfokus). */
  first: HTMLElement;
  /** Liest die aktuellen Eingaben (roh, noch nicht geprüft). */
  read(): ItemMetaInput;
  /** Leert alle Felder. */
  clear(): void;
}

function datalist(id: string, values: readonly string[] | undefined): HTMLElement | null {
  if (!values || values.length === 0) return null;
  return h('datalist', { id }, ...values.map((v) => h('option', { value: v })));
}

/**
 * Erzeugt die Eingabefelder.
 * @param idPrefix - Präfix für eindeutige Element-IDs.
 * @param initial - Startwerte.
 * @param suggestions - optionale Vorschläge für Kategorie, Hersteller und Geschäft.
 * @returns Felder, Fokuselement, Lese- und Löschfunktion.
 */
export function metaFields(idPrefix: string, initial: ItemMeta = {}, suggestions: MetaSuggestions = {}): MetaFields {
  const label = h('input', { id: `${idPrefix}-label`, class: 'input', type: 'text', maxlength: META_LIMITS.label, value: initial.label ?? '', autocomplete: 'off', placeholder: 'z. B. Bio-Äpfel 1 kg' });
  const catListId = `${idPrefix}-cat-list`;
  const mfgListId = `${idPrefix}-mfg-list`;
  const storeListId = `${idPrefix}-store-list`;
  const category = h('input', { id: `${idPrefix}-category`, class: 'input', type: 'text', maxlength: META_LIMITS.category, value: initial.category ?? '', autocomplete: 'off', placeholder: 'z. B. Obst, Getränke, Aktion', ...(suggestions.categories?.length ? { list: catListId } : {}) });
  const manufacturer = h('input', { id: `${idPrefix}-manufacturer`, class: 'input', type: 'text', maxlength: META_LIMITS.manufacturer, value: initial.manufacturer ?? '', autocomplete: 'off', placeholder: 'z. B. Migros, Bosch, Eigenmarke', ...(suggestions.manufacturers?.length ? { list: mfgListId } : {}) });
  const store = h('input', { id: `${idPrefix}-store`, class: 'input', type: 'text', maxlength: META_LIMITS.store, value: initial.store ?? '', autocomplete: 'off', placeholder: 'z. B. Filiale Bern, Lager Nord', ...(suggestions.stores?.length ? { list: storeListId } : {}) });
  const purpose = h('input', { id: `${idPrefix}-purpose`, class: 'input', type: 'text', maxlength: META_LIMITS.purpose, value: initial.purpose ?? '', autocomplete: 'off', placeholder: 'z. B. Kassentest, Aktion, Retoure' });
  const note = h('textarea', { id: `${idPrefix}-note`, class: 'input textarea', rows: 3, maxlength: META_LIMITS.note, placeholder: 'Ein Satz oder eine Notiz zu diesem Code' });
  note.value = initial.note ?? '';
  const tags = h('input', { id: `${idPrefix}-tags`, class: 'input', type: 'text', value: (initial.tags ?? []).join(', '), autocomplete: 'off', placeholder: 'mit Komma trennen, z. B. Obst, Aktion' });
  const validFrom = h('input', { id: `${idPrefix}-valid-from`, class: 'input', type: 'date', value: initial.validFrom ?? '' });
  const clearFrom = h('button', { type: 'button', class: 'btn btn--compact', title: 'Startdatum löschen', 'aria-label': 'Startdatum löschen', onclick: () => (validFrom.value = '') }, '✕');
  const expires = h('input', { id: `${idPrefix}-expires`, class: 'input', type: 'date', value: initial.expiresAt ?? '' });
  const clearDate = h('button', { type: 'button', class: 'btn btn--compact', title: 'Ablaufdatum löschen', 'aria-label': 'Ablaufdatum löschen', onclick: () => (expires.value = '') }, '✕');

  // Optionales Produktbild
  let currentImage: string | undefined = initial.image;
  const imgInput = h('input', { id: `${idPrefix}-image`, class: 'input', type: 'file', accept: 'image/*' });
  const imgPreview = h('div', { class: 'meta-image-preview' });
  const imgErr = h('p', { class: 'meta-image-err', role: 'alert' });
  const renderImagePreview = (): void => {
    if (!currentImage) {
      setChildren(imgPreview);
      return;
    }
    const removeBtn = h(
      'button',
      {
        type: 'button',
        class: 'btn btn--danger',
        id: `${idPrefix}-image-remove`,
        onclick: () => {
          currentImage = undefined;
          imgInput.value = '';
          imgErr.textContent = '';
          imgErr.className = 'meta-image-err';
          renderImagePreview();
        }
      },
      'Bild entfernen'
    );
    setChildren(
      imgPreview,
      h('img', { src: currentImage, alt: 'Vorschau Produktbild', class: 'meta-image-thumb' }),
      removeBtn
    );
  };
  renderImagePreview();

  imgInput.addEventListener('change', () => {
    const file = imgInput.files?.[0];
    if (!file) return;
    imgErr.textContent = '';
    imgErr.className = 'meta-image-err';
    void readAndCompressImage(file)
      .then((dataUrl) => {
        currentImage = dataUrl;
        renderImagePreview();
      })
      .catch((error: unknown) => {
        imgInput.value = '';
        imgErr.className = 'field__error';
        imgErr.textContent = error instanceof AppError ? error.userMessage : 'Das Bild konnte nicht geladen werden.';
      });
  });

  const field = (id: string, text: string, control: HTMLElement, hint?: string): HTMLElement =>
    h('div', { class: 'field' }, h('label', { for: id }, text), control, hint ? h('p', { class: 'hint' }, hint) : null);

  const element = h(
    'div',
    { class: 'meta-fields' },
    field(`${idPrefix}-label`, 'Wort (Bezeichnung)', label),
    h(
      'div',
      { class: 'meta-grid' },
      field(`${idPrefix}-category`, 'Produktkategorie', category),
      field(`${idPrefix}-manufacturer`, 'Hersteller / Marke', manufacturer),
      field(`${idPrefix}-store`, 'Geschäft / Ort', store),
      field(`${idPrefix}-purpose`, 'Nutzen', purpose)
    ),
    datalist(catListId, suggestions.categories),
    datalist(mfgListId, suggestions.manufacturers),
    datalist(storeListId, suggestions.stores),
    field(`${idPrefix}-note`, 'Satz (Notiz)', note),
    field(`${idPrefix}-tags`, 'Tags', tags, `Höchstens ${META_LIMITS.tags} Tags, mit Komma trennen.`),
    h(
      'div',
      { class: 'meta-grid' },
      h('div', { class: 'field' }, h('label', { for: `${idPrefix}-valid-from` }, 'Gültig ab (optional)'), h('div', { class: 'inline inline--nowrap' }, validFrom, clearFrom), h('p', { class: 'hint' }, 'Leer = sofort gültig.')),
      h('div', { class: 'field' }, h('label', { for: `${idPrefix}-expires` }, 'Gültig bis / Ablaufdatum (optional)'), h('div', { class: 'inline inline--nowrap' }, expires, clearDate), h('p', { class: 'hint' }, 'Ab Folgetag abgelaufen. Leer = unbegrenzt.'))
    ),
    h('div', { class: 'field' }, h('label', { for: `${idPrefix}-image` }, 'Produkt-/Aktionsbild (optional)'), imgInput, imgErr, imgPreview, h('p', { class: 'hint' }, 'Wird nur lokal gespeichert und automatisch verkleinert.'))
  );

  return {
    element,
    first: label,
    read: () => ({
      label: label.value,
      category: category.value,
      manufacturer: manufacturer.value,
      store: store.value,
      purpose: purpose.value,
      note: note.value,
      tags: tags.value,
      validFrom: validFrom.value,
      expiresAt: expires.value,
      image: currentImage ?? ''
    }),
    clear: () => {
      label.value = '';
      category.value = '';
      manufacturer.value = '';
      store.value = '';
      purpose.value = '';
      note.value = '';
      tags.value = '';
      validFrom.value = '';
      expires.value = '';
      currentImage = undefined;
      imgInput.value = '';
      imgErr.textContent = '';
      renderImagePreview();
    }
  };
}
