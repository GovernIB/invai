import { computed, signal } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { ActiveFilterField } from '@models/active-filter.model';
import { fnBuildActiveFilterChips, fnClearFilterControl } from '@shared/utils/active-filters.utils';

/**
 * The chips of the applied filters of a list: what the last search filtered by, not what is still
 * being typed in the form. The list tells it each search it applies, and clears the field of a chip
 * before searching again.
 */
export class ActiveFiltersState {
  private readonly applied = signal<object | null>(null);

  readonly chips = computed(() =>
    fnBuildActiveFilterChips(this.applied(), this.fields(), this.locale),
  );

  /** `fields` is read lazily, so a subclass may still declare its fields after this is built. */
  constructor(
    private readonly fields: () => readonly ActiveFilterField[],
    private readonly locale: string,
  ) {}

  apply(filters: object): void {
    this.applied.set(filters);
  }

  /** Clears the field of a chip in the form; the list then searches again. */
  clear(form: FormGroup, key: string): boolean {
    const control = form.get(key);
    if (!control) return false;
    fnClearFilterControl(
      control,
      this.fields().find((field) => field.key === key),
    );
    return true;
  }
}
