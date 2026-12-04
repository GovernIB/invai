import { RICH_TEXT_TOOLBAR_LABELS as labels } from './rich-text-toolbar.i18n';

interface PickerNames {
  readonly name: string;
  /** Names of the values; a value missing here, such as a colour, is named by itself. */
  readonly values?: Readonly<Record<string, string>>;
  /** Whether Quill shows the value as text (`data-label`) instead of an icon or a swatch. */
  readonly textual?: boolean;
}

/** Keyed by the format class Quill copies from the `<select>` onto its picker. */
const PICKERS: Readonly<Record<string, PickerNames>> = {
  'ql-header': {
    name: labels.paragraphStyle,
    textual: true,
    values: { '': labels.normal, '1': labels.heading, '2': labels.subheading },
  },
  'ql-font': {
    name: labels.font,
    textual: true,
    values: { '': labels.sansSerif, serif: labels.serif, monospace: labels.monospace },
  },
  'ql-align': {
    name: labels.alignment,
    values: {
      '': labels.alignLeft,
      center: labels.alignCenter,
      right: labels.alignRight,
      justify: labels.alignJustify,
    },
  },
  // Quill's default swatch has no value; it shows, and is named after, the colour it stands for.
  'ql-color': { name: labels.textColor, values: { '': '#000000' } },
  'ql-background': { name: labels.backgroundColor, values: { '': '#ffffff' } },
};

const BUTTONS: readonly (readonly [selector: string, name: string])[] = [
  ['.ql-bold', labels.bold],
  ['.ql-italic', labels.italic],
  ['.ql-underline', labels.underline],
  ['.ql-list[value="ordered"]', labels.orderedList],
  ['.ql-list[value="bullet"]', labels.bulletList],
  ['.ql-link', labels.link],
  ['.ql-image', labels.image],
  ['.ql-code-block', labels.codeBlock],
  ['.ql-clean', labels.clean],
];

/**
 * Names the controls of a Quill toolbar in the active locale. Quill replaces each toolbar
 * `<select>` with a `role="button"` picker that has no accessible name, and PrimeNG's default
 * toolbar names its buttons in English. A picker's name also states its current value, which
 * Quill changes as the caret moves, so it is kept in sync until the returned function is called.
 */
export function nameRichTextToolbar(toolbar: HTMLElement): () => void {
  for (const [selector, name] of BUTTONS) {
    toolbar
      .querySelectorAll(`button${selector}`)
      .forEach((button) => button.setAttribute('aria-label', name));
  }

  const observers = Array.from(toolbar.querySelectorAll<HTMLElement>('.ql-picker')).flatMap(
    namePicker,
  );
  return () => observers.forEach((observer) => observer.disconnect());
}

function namePicker(picker: HTMLElement): MutationObserver[] {
  const names = Object.entries(PICKERS).find(([format]) => picker.classList.contains(format))?.[1];
  const label = picker.querySelector<HTMLElement>('.ql-picker-label');
  if (!names || !label) return [];

  const valueName = (element: HTMLElement): string => {
    const value = element.getAttribute('data-value') ?? '';
    return names.values?.[value] ?? value;
  };

  picker.querySelectorAll<HTMLElement>('.ql-picker-item').forEach((item) => {
    const name = valueName(item);
    if (!name) return;
    item.setAttribute('aria-label', name);
    // Quill copies the selected item's data-label onto the label, so localizing the items is enough
    // to keep the visible value localized after the first selection.
    if (names.textual) item.setAttribute('data-label', name);
  });

  const nameLabel = (): void => {
    const value = valueName(label);
    label.setAttribute('aria-label', value ? `${names.name}: ${value}` : names.name);
    if (names.textual && label.hasAttribute('data-label')) label.setAttribute('data-label', value);
  };
  nameLabel();

  const observer = new MutationObserver(nameLabel);
  observer.observe(label, { attributeFilter: ['data-value'] });
  return [observer];
}
