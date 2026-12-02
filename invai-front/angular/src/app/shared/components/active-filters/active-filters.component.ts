import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { ActiveFilterChip } from '@models/active-filter.model';
import {
  ACTIVE_FILTERS_REMOVE,
  ACTIVE_FILTERS_REMOVED,
  ACTIVE_FILTERS_TITLE,
} from './active-filters.i18n';

/** Values shown in a chip; the rest are counted, and read in full by screen readers. */
const VISIBLE_VALUES = 3;

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

let nextId = 0;

/**
 * The filters of the applied search, one chip each, over the table they filter; with none applied
 * it shows nothing. Each chip says what it filters by and, unless the list cannot do without it, a
 * button to take it out; the owner clears the field and searches again. Focus moves to the next
 * button, or past the chips (usually to the table) when no button is left.
 */
@Component({
  selector: 'app-active-filters',
  standalone: true,
  templateUrl: './active-filters.component.html',
  styleUrl: './active-filters.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActiveFiltersComponent {
  chips = input.required<readonly ActiveFilterChip[]>();
  title = input(ACTIVE_FILTERS_TITLE);

  remove = output<string>();

  protected readonly titleId = `active-filters-title-${nextId++}`;
  protected readonly announcement = signal('');

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly removeButtons = viewChildren<ElementRef<HTMLButtonElement>>('removeButton');

  protected shownValues(chip: ActiveFilterChip): string {
    return chip.values.slice(0, VISIBLE_VALUES).join(', ');
  }

  protected hiddenValues(chip: ActiveFilterChip): readonly string[] {
    return chip.values.slice(VISIBLE_VALUES);
  }

  protected chipText(chip: ActiveFilterChip): string {
    return chip.values.length ? `${chip.label}: ${chip.values.join(', ')}` : chip.label;
  }

  protected removeLabel(chip: ActiveFilterChip): string {
    return ACTIVE_FILTERS_REMOVE(this.chipText(chip));
  }

  protected onRemove(chip: ActiveFilterChip, button: HTMLButtonElement): void {
    const index = this.removeButtons().findIndex(({ nativeElement }) => nativeElement === button);
    this.announcement.set(ACTIVE_FILTERS_REMOVED(chip.label));
    this.remove.emit(chip.key);

    // The owner searches again at once, so the chips are already the new ones when this runs.
    afterNextRender(
      () => {
        const buttons = this.removeButtons();
        const next = buttons[Math.min(index, buttons.length - 1)]?.nativeElement;
        (next ?? this.focusableAfterChips())?.focus();
      },
      { injector: this.injector },
    );
  }

  /** What Tab would reach after the chips, so the keyboard keeps its place in the page. */
  private focusableAfterChips(): HTMLElement | undefined {
    const candidates = this.host.ownerDocument.querySelectorAll<HTMLElement>(FOCUSABLE);
    return Array.from(candidates).find(
      (element) =>
        !this.host.contains(element) &&
        this.host.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING &&
        !element.closest('[hidden], [inert], [aria-hidden="true"]'),
    );
  }
}
