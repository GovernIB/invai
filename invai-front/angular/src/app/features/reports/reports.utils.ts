import { formatDate } from '@angular/common';
import { HttpParams } from '@angular/common/http';
import { ApplicationStatus, ApplicationStatusCode } from '@features/applications/applications.model';
import { KeyLabel } from '@models/table.model';

import {
  ApplicationReportColumn,
  ApplicationReportCriteria,
  ApplicationReportRow,
  ReportCell,
  ReportColumnDefinition,
  ReportTableRow,
} from './reports.model';

/** How the values of a cell are written: the fields of a list item are joined by this separator. */
export const REPORT_FIELD_SEPARATOR = ' - ';

/** Texts the cells need: booleans and the codes the back-end sends untranslated. */
export interface ReportCellTexts {
  yes: string;
  no: string;
  /** Labels of the coded values, by the last segment of their path (e.g. `validationStatus`). */
  codes: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

const ISO_DATE = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)?$/;

const STATUS_BY_CODE: Record<ApplicationStatusCode, ApplicationStatus> = {
  [ApplicationStatusCode.ACTIVE]: ApplicationStatus.ACTIVE,
  [ApplicationStatusCode.INACTIVE]: ApplicationStatus.INACTIVE,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isSpanish = (locale: string) => locale.toLowerCase().startsWith('es');

/** A date as `dd/MM/yyyy`, with the time only when it is not midnight. */
function formatReportDate(value: string, locale: string): string | null {
  const match = ISO_DATE.exec(value);
  if (!match) return null;

  const [, date, hours, minutes] = match;
  const hasTime = hours !== undefined && !(hours === '00' && minutes === '00');
  return hasTime
    ? formatDate(value, 'dd/MM/yyyy HH:mm', locale)
    : formatDate(date, 'dd/MM/yyyy', locale);
}

function formatValue(
  value: unknown,
  segment: string,
  locale: string,
  texts: ReportCellTexts,
): string {
  if (value === null || value === undefined || typeof value === 'object') return '';
  if (typeof value === 'boolean') return value ? texts.yes : texts.no;

  const text = String(value).trim();
  const coded = texts.codes[segment]?.[text];
  if (coded) return coded;
  return formatReportDate(text, locale) ?? text;
}

/**
 * Reads a dot path the way the CSV does: a list met on the way joins the values of its items with
 * commas, and in Spanish a `name` gives way to its `nameEs` when there is one.
 */
export function readReportPath(
  node: unknown,
  path: string,
  locale: string,
  texts: ReportCellTexts,
): string {
  const segments = path.split('.');
  let current: unknown = node;

  for (let index = 0; index < segments.length; index++) {
    if (Array.isArray(current)) {
      const rest = segments.slice(index).join('.');
      return current
        .map((item) => readReportPath(item, rest, locale, texts))
        .filter(Boolean)
        .join(', ');
    }
    if (!isRecord(current)) return '';

    const segment = segments[index];
    const isLast = index === segments.length - 1;
    const spanishName = current['nameEs'];
    current =
      isLast && segment === 'name' && isSpanish(locale) && typeof spanishName === 'string' && spanishName.trim()
        ? spanishName
        : current[segment];
  }

  return formatValue(current, segments[segments.length - 1], locale, texts);
}

function readCell(
  row: ApplicationReportRow,
  column: ReportColumnDefinition,
  locale: string,
  texts: ReportCellTexts,
): ReportCell {
  if (column.key === 'status') {
    return { kind: 'status', status: row.status ? (STATUS_BY_CODE[row.status] ?? null) : null };
  }
  if (!column.list) {
    return { kind: 'text', text: readReportPath(row, column.paths[0], locale, texts) };
  }

  const items = (row[column.list] as unknown[] | null | undefined) ?? [];
  return {
    kind: 'list',
    items: items
      .map((item) =>
        column.paths
          .map((path) => readReportPath(item, path, locale, texts))
          .filter(Boolean)
          .join(REPORT_FIELD_SEPARATOR),
      )
      .filter(Boolean),
  };
}

/** Renders every column of a row once, so the table only prints the cells. */
export function toReportTableRow(
  row: ApplicationReportRow,
  columns: readonly ReportColumnDefinition[],
  locale: string,
  texts: ReportCellTexts,
): ReportTableRow {
  const cells: Record<string, ReportCell> = {};
  for (const column of columns) {
    cells[column.key] = readCell(row, column, locale, texts);
  }
  return { id: row.id, cells };
}

/**
 * Table columns: the ones the back-end lists, in its order and with its headers, that the front
 * knows how to read. A column the front does not know is left out rather than shown empty.
 */
export function toReportTableColumns(
  columns: readonly ApplicationReportColumn[],
  definitions: readonly ReportColumnDefinition[],
): KeyLabel[] {
  const definitionsByKey = new Map(definitions.map((definition) => [definition.key, definition]));
  return columns.flatMap(({ key, name }) => {
    const definition = definitionsByKey.get(key);
    if (!definition) return [];
    return [
      {
        key,
        label: name || key,
        sortBy: definition.sortBy,
        wrap: definition.wrap,
        minWidth: definition.minWidth,
        maxWidth: definition.maxWidth,
      },
    ];
  });
}

const isBlankCriterion = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === 'string' && !value.trim()) ||
  (Array.isArray(value) && value.length === 0);

/**
 * Drops the filters that do not filter (empty texts and lists, `null`) and trims the texts. The
 * export refuses unknown properties, so only real criteria may reach the request.
 */
export function compactReportCriteria(criteria: ApplicationReportCriteria): ApplicationReportCriteria {
  const compact: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(criteria)) {
    if (isBlankCriterion(value)) continue;
    compact[key] = typeof value === 'string' ? value.trim() : value;
  }
  return compact as ApplicationReportCriteria;
}

/** The criteria as query parameters; a list repeats its parameter once per value. */
export function reportCriteriaHttpParams(
  criteria: ApplicationReportCriteria,
  params: HttpParams = new HttpParams(),
): HttpParams {
  let httpParams = params;
  for (const [key, value] of Object.entries(compactReportCriteria(criteria))) {
    if (Array.isArray(value)) {
      for (const item of value) httpParams = httpParams.append(key, String(item));
    } else {
      httpParams = httpParams.set(key, String(value));
    }
  }
  return httpParams;
}
