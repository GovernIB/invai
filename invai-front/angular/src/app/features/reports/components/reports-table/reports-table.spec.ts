import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ApplicationStatus } from '@features/applications/applications.model';
import { ActionParams, KeyLabel } from '@models/table.model';

import { ReportTableRow } from '../../reports.model';
import { ReportsTable, ReportTableAction } from './reports-table';

class ResizeObserverMock implements ResizeObserver {
  disconnect(): void {}
  observe(): void {}
  unobserve(): void {}
}

globalThis.ResizeObserver ??= ResizeObserverMock;

const COLUMNS: KeyLabel[] = [
  { key: 'code', label: 'Codi', sortBy: 'code' },
  { key: 'status', label: 'Estat', sortBy: 'status.name' },
  { key: 'systems', label: 'Sistemes', wrap: true },
];

const ROW: ReportTableRow = {
  id: 7,
  cells: {
    code: { kind: 'text', text: 'APP-007' },
    status: { kind: 'status', status: ApplicationStatus.ACTIVE },
    systems: { kind: 'list', items: ['app01 - jboss - 8', 'app02'] },
  },
};

describe('ReportsTable', () => {
  let fixture: ComponentFixture<ReportsTable>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ReportsTable] }).compileComponents();
    fixture = TestBed.createComponent(ReportsTable);
    fixture.componentRef.setInput('columns', COLUMNS);
    fixture.componentRef.setInput('itemsList', { items: [ROW], total: 31 });
  });

  const body = () => fixture.nativeElement.querySelector('.p-datatable-tbody') as HTMLElement;

  it('prints text, status and list cells', () => {
    fixture.detectChanges();
    const cells = Array.from(body().querySelectorAll('tr:first-child > td')) as HTMLElement[];

    expect(cells[0].textContent?.trim()).toBe('APP-007');
    expect(cells[1].querySelector('app-status-tag')?.textContent?.trim()).toBe('Actiu');
    expect(Array.from(cells[2].querySelectorAll('li')).map((item) => item.textContent?.trim())).toEqual([
      'app01 - jboss - 8',
      'app02',
    ]);
  });

  it('makes the sortable headers sortable by their back-end path', () => {
    fixture.detectChanges();
    const sortable = Array.from(
      fixture.nativeElement.querySelectorAll('th[psortablecolumn], th.p-datatable-sortable-column'),
    ) as HTMLElement[];

    expect(sortable.map((header) => header.textContent?.trim())).toEqual(['Codi', 'Estat']);
  });

  it('keeps the rows while loading and only marks the table busy', () => {
    fixture.componentRef.setInput('isLoading', true);
    fixture.detectChanges();

    const container = fixture.nativeElement.querySelector('.invai-table-loading-container');
    expect(container.getAttribute('aria-busy')).toBe('true');
    expect(fixture.nativeElement.querySelector('.invai-table-refresh-indicator')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.p-datatable-mask')).toBeNull();
    expect(body().textContent).toContain('APP-007');
  });

  it('opens the application on a click and Enter, not from its menu button', () => {
    const actions: ActionParams<ReportTableRow>[] = [];
    fixture.componentInstance.onSelectAction.subscribe((action) => actions.push(action));
    fixture.detectChanges();
    const row = body().querySelector('tr.invai-table-consultable-row') as HTMLTableRowElement;
    const menuButton = row.querySelector('button') as HTMLButtonElement;

    row.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    menuButton.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    menuButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(actions).toEqual([
      { action: ReportTableAction.View, params: ROW },
      { action: ReportTableAction.View, params: ROW },
    ]);
  });

  it('spans the empty message across the columns and the actions', () => {
    fixture.componentRef.setInput('itemsList', { items: [], total: 0 });
    fixture.detectChanges();

    const empty = body().querySelector('td[colspan]') as HTMLTableCellElement;
    expect(empty.colSpan).toBe(COLUMNS.length + 1);
  });

  it('stripes the rows', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.p-datatable-striped')).not.toBeNull();
  });
});
