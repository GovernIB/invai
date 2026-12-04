import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TableLazyLoadEvent } from 'primeng/table';

import { ADMINISTRATIVE_UNIT_SYNC_DIFFERENCES_COLUMNS } from '../../administrative-units-sync.constants';
import {
  AdministrativeUnitSyncDifference,
  AdministrativeUnitSyncDifferenceField,
  AdministrativeUnitSyncDifferenceType,
} from '../../administrative-units.model';
import { AdministrativeUnitSyncDifferencesTable } from './administrative-unit-sync-differences-table';

class ResizeObserverMock implements ResizeObserver {
  disconnect(): void {}
  observe(): void {}
  unobserve(): void {}
}

globalThis.ResizeObserver ??= ResizeObserverMock;

const ADDED: AdministrativeUnitSyncDifference = {
  unitCode: 'A04099999',
  unitName: 'Nova unitat',
  type: AdministrativeUnitSyncDifferenceType.ADDED,
  field: null,
  oldValue: null,
  newValue: null,
};
const RENAMED: AdministrativeUnitSyncDifference = {
  unitCode: 'A04003004',
  unitName: 'Conselleria de Salut',
  type: AdministrativeUnitSyncDifferenceType.MODIFIED,
  field: AdministrativeUnitSyncDifferenceField.NAME,
  oldValue: 'Conselleria de Salut i Consum',
  newValue: 'Conselleria de Salut',
};
const EXTINGUISHED: AdministrativeUnitSyncDifference = {
  ...RENAMED,
  field: AdministrativeUnitSyncDifferenceField.STATE,
  oldValue: 'V',
  newValue: 'E',
};
const COOFFICIAL_ADDED: AdministrativeUnitSyncDifference = {
  ...RENAMED,
  field: AdministrativeUnitSyncDifferenceField.NAME_COOFFICIAL,
  oldValue: null,
  newValue: 'Conselleria de Salut',
};
const REMOVED: AdministrativeUnitSyncDifference = {
  ...ADDED,
  unitCode: 'A04999901',
  unitName: 'Unitat de prova',
  type: AdministrativeUnitSyncDifferenceType.REMOVED,
};

describe('AdministrativeUnitSyncDifferencesTable', () => {
  let fixture: ComponentFixture<AdministrativeUnitSyncDifferencesTable>;
  const root = () => fixture.nativeElement as HTMLElement;
  const rows = () => [...root().querySelectorAll<HTMLTableRowElement>('.p-datatable-tbody > tr')];
  const cells = (row: Element) =>
    [...row.querySelectorAll('td')].map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim());

  function render(
    items: AdministrativeUnitSyncDifference[],
    options: { isLoading?: boolean; isInitialLoading?: boolean; total?: number } = {},
  ) {
    fixture.componentRef.setInput('itemsList', { items, total: options.total ?? items.length });
    fixture.componentRef.setInput('isLoading', options.isLoading ?? false);
    fixture.componentRef.setInput('isInitialLoading', options.isInitialLoading ?? false);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdministrativeUnitSyncDifferencesTable],
    }).compileComponents();
    fixture = TestBed.createComponent(AdministrativeUnitSyncDifferencesTable);
    fixture.componentRef.setInput('columns', ADMINISTRATIVE_UNIT_SYNC_DIFFERENCES_COLUMNS);
  });

  it('shows each change in words: kind, field and values, states by their name', () => {
    render([ADDED, RENAMED, EXTINGUISHED, COOFFICIAL_ADDED, REMOVED]);

    expect(
      [...root().querySelectorAll('thead th')].map((cell) => cell.textContent?.trim()),
    ).toEqual(['Codi', 'Unitat orgànica', 'Canvi', 'Camp', 'Valor anterior', 'Valor nou']);
    expect(rows().map(cells)).toEqual([
      ['A04099999', 'Nova unitat', 'Afegida', '', '', ''],
      [
        'A04003004',
        'Conselleria de Salut',
        'Modificada',
        'Denominació',
        'Conselleria de Salut i Consum',
        'Conselleria de Salut',
      ],
      ['A04003004', 'Conselleria de Salut', 'Modificada', 'Estat', 'Vigent', 'Extingida'],
      [
        'A04003004',
        'Conselleria de Salut',
        'Modificada',
        'Denominació cooficial',
        'Sense valor',
        'Conselleria de Salut',
      ],
      ['A04999901', 'Unitat de prova', 'Eliminada', '', '', ''],
    ]);
  });

  it('is a striped read-only display: no hover, activation, tab stops or actions', () => {
    render([ADDED, RENAMED]);

    const table = root().querySelector('.p-datatable')!;
    expect(table.classList).toContain('p-datatable-striped');
    expect(table.classList).not.toContain('p-datatable-hoverable');
    expect(rows().some((row) => row.hasAttribute('tabindex'))).toBe(false);
    expect(root().querySelector('.invai-table-actions-column')).toBeNull();
  });

  it('sorts by code, unit and kind on the server', () => {
    render([ADDED]);
    const events: TableLazyLoadEvent[] = [];
    fixture.componentInstance.onPageChange.subscribe((event) => events.push(event));

    const sortable = [
      ...root().querySelectorAll<HTMLElement>(
        'thead th[pSortableColumn], thead th.p-datatable-sortable-column',
      ),
    ];
    expect(sortable.map((cell) => cell.textContent?.trim())).toEqual([
      'Codi',
      'Unitat orgànica',
      'Canvi',
    ]);

    sortable[0].click();
    fixture.detectChanges();
    expect(events.at(-1)).toMatchObject({ sortField: 'unitCode', sortOrder: 1, first: 0 });
  });

  it('keeps the rows under a transparent busy layer while it refreshes', () => {
    render([ADDED], { isLoading: true });

    const container = root().querySelector('.invai-table-loading-container')!;
    expect(container.getAttribute('aria-busy')).toBe('true');
    expect(container.querySelector('.invai-table-refresh-indicator')).not.toBeNull();
    expect(rows().map(cells)[0][0]).toBe('A04099999');
    expect(root().querySelector('.p-datatable-mask')).toBeNull();
  });

  it('shows skeleton rows only on the initial load and then the empty message', () => {
    render([], { isLoading: true, isInitialLoading: true });
    expect(root().querySelectorAll('.invai-table-skeleton-row')).toHaveLength(10);
    expect(root().querySelector('.invai-table-refresh-indicator')).toBeNull();

    render([]);
    expect(rows().map(cells)).toEqual([["No s'han trobat resultats"]]);
    expect(rows()[0].querySelector('td')?.getAttribute('colspan')).toBe('6');
  });
});
