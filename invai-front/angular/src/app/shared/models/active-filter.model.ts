/** A filter of the applied search, shown as a chip over the table. */
export interface ActiveFilterChip {
  /** The form control the filter comes from. */
  key: string;
  label: string;
  /** The applied values as text; none for a filter that is only on or off, such as a switch. */
  values: readonly string[];
  /** False for a filter the list cannot do without, which shows no button to take it out. */
  removable: boolean;
}

/** The text of an applied value; null shows no chip for it. */
export type ActiveFilterFormat = (value: unknown) => string | readonly string[] | null;

/**
 * How a filter of the form reads as a chip. Only the filters with a field show a chip, in the
 * order of the fields.
 */
export interface ActiveFilterField<TKey extends string = string> {
  key: TKey;
  label: string;
  /**
   * The text of the value. By default a text is shown as typed, an option by its `label`, a date
   * by day, and a switch that is on by the label alone.
   */
  format?: ActiveFilterFormat;
  /** False when the list cannot search without the filter; true by default. */
  removable?: boolean;
}
