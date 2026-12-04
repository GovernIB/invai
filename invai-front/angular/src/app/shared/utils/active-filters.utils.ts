import { formatDate } from '@angular/common';
import { AbstractControl, FormControl } from '@angular/forms';
import {
  ActiveFilterChip,
  ActiveFilterField,
  ActiveFilterFormat,
} from '@models/active-filter.model';
import { SOFT_DELETE_STATUS_OPTIONS } from '@shared/constants/soft-delete-status.constants';

const DATE_FORMAT = 'dd/MM/yyyy';

interface LabelledOption {
  label: string;
  value?: unknown;
  id?: unknown;
}

/** Whether a value filters nothing: no value, blank text or no item chosen. */
function isBlank(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

function hasLabel(value: object): value is { label: string } {
  return typeof (value as { label?: unknown }).label === 'string';
}

function itemText(item: unknown, locale: string): string | null {
  if (isBlank(item)) return null;
  if (typeof item === 'string') return item.trim();
  if (item instanceof Date) return formatDate(item, DATE_FORMAT, locale);
  if (typeof item === 'object' && item !== null && hasLabel(item)) return item.label;
  return String(item);
}

function defaultFormat(value: unknown, locale: string): readonly string[] | null {
  // A switch that is on filters by its label alone; off, it filters nothing.
  if (typeof value === 'boolean') return value ? [] : null;
  const items = Array.isArray(value) ? value : [value];
  const texts = items.flatMap((item) => itemText(item, locale) ?? []);
  return texts.length ? texts : null;
}

/** The applied filters that have a field, as chips in the order of the fields. */
export function fnBuildActiveFilterChips(
  filters: object | null,
  fields: readonly ActiveFilterField[],
  locale: string,
): ActiveFilterChip[] {
  if (!filters) return [];
  const values = filters as Record<string, unknown>;

  return fields.flatMap(({ key, label, format, removable = true }) => {
    const value = values[key];
    if (isBlank(value)) return [];
    const text = format ? format(value) : defaultFormat(value, locale);
    if (text === null) return [];
    return [{ key, label, values: typeof text === 'string' ? [text] : [...text], removable }];
  });
}

/**
 * Reads the chosen values by the label of their option, found by its `value` (or its `id`); a value
 * whose option is not loaded is shown as it is.
 */
export function fnOptionsFilterFormat(
  options: () => readonly LabelledOption[] | null | undefined,
  valueKey: 'value' | 'id' = 'value',
): ActiveFilterFormat {
  return (value) => {
    const list = options() ?? [];
    const items = Array.isArray(value) ? value : [value];
    return items.map(
      (item) => list.find((option) => option[valueKey] === item)?.label ?? String(item),
    );
  };
}

/**
 * The status filter of the catalogs that are deactivated rather than deleted. Where the back-end
 * cannot list the inactive ones yet, the status cannot be taken out.
 */
export function fnSoftDeleteStatusFilterField(
  label: string,
  { removable = true }: { removable?: boolean } = {},
): ActiveFilterField<'status'> {
  return {
    key: 'status',
    label,
    format: fnOptionsFilterFormat(() => SOFT_DELETE_STATUS_OPTIONS),
    removable,
  };
}

/** Reads a yes/no choice, for filters where "no" also filters. */
export function fnYesNoFilterFormat(yes: string, no: string): ActiveFilterFormat {
  return (value) => (typeof value === 'boolean' ? (value ? yes : no) : null);
}

/**
 * Clears the field of a filter so that it shows no chip. A field that starts empty goes back to its
 * start; one that starts on a value (such as the active status) is emptied, as clearing it in the
 * form would. A switch is turned off, unless its field shows "no" as a filter too.
 */
export function fnClearFilterControl(control: AbstractControl, field?: ActiveFilterField): void {
  const initial: unknown = control instanceof FormControl ? control.defaultValue : null;
  const current: unknown = control.value;
  let cleared: unknown = null;
  if (isBlank(initial)) cleared = initial;
  else if (typeof current === 'boolean' && !field?.format) cleared = false;
  else if (Array.isArray(current)) cleared = [];
  else if (typeof current === 'string') cleared = '';

  control.setValue(cleared);
  control.markAsDirty();
}
