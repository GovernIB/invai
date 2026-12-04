const DESKTOP_SPANS: Record<string, number> = {
  'invai-filter-field--compact': 2,
  'invai-filter-field--short': 3,
  'invai-filter-field--standard': 4,
  'invai-filter-field--wide': 5,
  'invai-filter-field--half': 6,
  'invai-filter-field--full': 12,
};

/**
 * Spans of each row of a semantic search filter grid on its 12-column desktop layout, in DOM
 * order, so a spec can assert that every row is full.
 */
export function searchFilterDesktopRows(grid: Element): number[][] {
  const rows: number[][] = [];
  let row: number[] = [];
  for (const field of Array.from(grid.children)) {
    const spanClass = Array.from(field.classList).find((name) => name in DESKTOP_SPANS);
    const span = spanClass ? DESKTOP_SPANS[spanClass] : 4;
    if (row.reduce((total, value) => total + value, 0) + span > 12) {
      rows.push(row);
      row = [];
    }
    row.push(span);
  }
  rows.push(row);
  return rows;
}
