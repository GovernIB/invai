import { registerLocaleData } from '@angular/common';
import localeCa from '@angular/common/locales/ca';
import localeEs from '@angular/common/locales/es';
import { ApplicationStatus, ApplicationStatusCode } from '@features/applications/applications.model';

import { REPORT_COLUMN_DEFINITIONS } from './reports.columns';
import { ApplicationReportRow } from './reports.model';
import {
  compactReportCriteria,
  readReportPath,
  reportCriteriaHttpParams,
  ReportCellTexts,
  toReportTableColumns,
  toReportTableRow,
} from './reports.utils';

registerLocaleData(localeCa);
registerLocaleData(localeEs);

const TEXTS: ReportCellTexts = {
  yes: 'Sí',
  no: 'No',
  codes: { validationStatus: { NOT_VALIDATED: 'Pendent de validar' } },
};

function row(overrides: Partial<ApplicationReportRow> = {}): ApplicationReportRow {
  return {
    id: 7,
    code: 'APP-007',
    prefix: 'TRA',
    name: 'Tramitació TIC',
    description: null,
    status: ApplicationStatusCode.ACTIVE,
    expirationDate: null,
    dir3Mismatch: false,
    category: { id: 1, name: 'Gestió', nameEs: 'Gestión' },
    systemType: null,
    field: null,
    commission: null,
    admUnit: { code: 'A04', name: 'Direcció General' },
    responsibles: [],
    authorizeds: [],
    systemDatabase: null,
    systems: [],
    databases: [],
    development: null,
    providers: [],
    technologies: [],
    security: null,
    ensClassifications: [],
    measures: [],
    risks: [],
    roles: [],
    webContexts: [],
    accessibility: null,
    data: null,
    integration: null,
    connections: [],
    documents: [],
    links: [],
    ...overrides,
  };
}

describe('readReportPath', () => {
  it('reads a nested name, in Spanish from nameEs when there is one', () => {
    const value = row();
    expect(readReportPath(value, 'category.name', 'ca', TEXTS)).toBe('Gestió');
    expect(readReportPath(value, 'category.name', 'es', TEXTS)).toBe('Gestión');
  });

  it('keeps the Catalan name in Spanish when nameEs is blank', () => {
    const value = { category: { name: 'Gestió', nameEs: ' ' } };
    expect(readReportPath(value, 'category.name', 'es', TEXTS)).toBe('Gestió');
  });

  it('keeps every capital T of a text, unlike a date', () => {
    expect(readReportPath(row(), 'name', 'ca', TEXTS)).toBe('Tramitació TIC');
  });

  it('writes dates as dd/MM/yyyy, with the time only when it is not midnight', () => {
    expect(readReportPath({ d: '2026-03-04' }, 'd', 'ca', TEXTS)).toBe('04/03/2026');
    expect(readReportPath({ d: '2026-03-04T00:00:00' }, 'd', 'ca', TEXTS)).toBe('04/03/2026');
    expect(readReportPath({ d: '2026-03-04T09:30:00' }, 'd', 'ca', TEXTS)).toBe('04/03/2026 09:30');
  });

  it('translates booleans and coded values', () => {
    expect(readReportPath({ flag: true }, 'flag', 'ca', TEXTS)).toBe('Sí');
    expect(readReportPath({ flag: false }, 'flag', 'ca', TEXTS)).toBe('No');
    expect(readReportPath({ validationStatus: 'NOT_VALIDATED' }, 'validationStatus', 'ca', TEXTS)).toBe(
      'Pendent de validar',
    );
  });

  it('joins the values of a list met on the way with commas', () => {
    const authorized = { authorizationTypes: [{ name: 'Lectura' }, { name: 'Escriptura' }] };
    expect(readReportPath(authorized, 'authorizationTypes.name', 'ca', TEXTS)).toBe(
      'Lectura, Escriptura',
    );
  });

  it('gives an empty text for a missing value or an object', () => {
    expect(readReportPath(row(), 'systemType.name', 'ca', TEXTS)).toBe('');
    expect(readReportPath(row(), 'category', 'ca', TEXTS)).toBe('');
  });
});

describe('toReportTableRow', () => {
  it('renders the status, the scalar columns and the lists', () => {
    const rendered = toReportTableRow(
      row({
        status: ApplicationStatusCode.INACTIVE,
        systems: [
          { system: { server: { name: 'app01' }, instance: 'jboss', version: '8' } },
          { system: { server: { name: 'app02' }, instance: null, version: '' } },
        ],
      }),
      REPORT_COLUMN_DEFINITIONS,
      'ca',
      TEXTS,
    );

    expect(rendered.id).toBe(7);
    expect(rendered.cells['status']).toEqual({ kind: 'status', status: ApplicationStatus.INACTIVE });
    expect(rendered.cells['admUnit']).toEqual({ kind: 'text', text: 'Direcció General' });
    expect(rendered.cells['systems']).toEqual({ kind: 'list', items: ['app01 - jboss - 8', 'app02'] });
    expect(rendered.cells['links']).toEqual({ kind: 'list', items: [] });
  });

  it('renders a cell for every column definition', () => {
    const rendered = toReportTableRow(row(), REPORT_COLUMN_DEFINITIONS, 'ca', TEXTS);
    expect(Object.keys(rendered.cells)).toEqual(REPORT_COLUMN_DEFINITIONS.map(({ key }) => key));
  });
});

describe('toReportTableColumns', () => {
  it('keeps the order and headers of the back-end and leaves out unknown columns', () => {
    const columns = toReportTableColumns(
      [
        { key: 'name', name: 'Nom' },
        { key: 'future', name: 'Columna nova' },
        { key: 'code', name: '' },
      ],
      REPORT_COLUMN_DEFINITIONS,
    );

    expect(columns.map(({ key, label, sortBy }) => ({ key, label, sortBy }))).toEqual([
      { key: 'name', label: 'Nom', sortBy: 'name' },
      { key: 'code', label: 'code', sortBy: 'code' },
    ]);
  });

  it('only lets the fields of the application be sorted', () => {
    const sortable = REPORT_COLUMN_DEFINITIONS.filter(({ sortBy }) => sortBy).map(({ key }) => key);
    expect(sortable).toEqual([
      'id',
      'code',
      'prefix',
      'name',
      'status',
      'expirationDate',
      'dir3Mismatch',
      'category',
      'systemType',
      'field',
      'commission',
      'admUnit',
    ]);
  });
});

describe('report criteria', () => {
  it('drops the filters that do not filter and trims the texts', () => {
    expect(
      compactReportCriteria({
        prefix: '  INV ',
        applicationName: '   ',
        categoryIds: [],
        fieldIds: [3],
        incomplete: undefined,
        hasData: false,
        quickSearch: '',
      }),
    ).toEqual({ prefix: 'INV', fieldIds: [3], hasData: false });
  });

  it('repeats a list parameter once per value', () => {
    const params = reportCriteriaHttpParams({ statusIds: [1, 2], admUnitCodes: ['A04'], prefix: 'INV' });

    expect(params.getAll('statusIds')).toEqual(['1', '2']);
    expect(params.getAll('admUnitCodes')).toEqual(['A04']);
    expect(params.get('prefix')).toBe('INV');
    expect(params.has('categoryIds')).toBe(false);
  });
});
