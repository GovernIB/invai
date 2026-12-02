import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActionParams } from '@models/table.model';
import { MenuItem } from 'primeng/api';
import { Menu } from 'primeng/menu';
import { Paginator } from 'primeng/paginator';
import { TableLazyLoadEvent } from 'primeng/table';

import { ADMINISTRATIVE_UNITS_TABLE_COLUMNS } from '../../administrative-units.constants';
import { AdministrativeUnit } from '../../administrative-units.model';
import {
  AdministrativeUnitsTable,
  AdministrativeUnitTableAction,
} from './administrative-units-table';

class ResizeObserverMock implements ResizeObserver {
  disconnect(): void {}
  observe(): void {}
  unobserve(): void {}
}

globalThis.ResizeObserver ??= ResizeObserverMock;

const ROOT: AdministrativeUnit = {
  code: 'A04003003',
  name: 'Govern de les Illes Balears',
  parentCode: 'A99999999',
  level: 1,
  state: { code: 'V', name: 'Vigent' },
  version: 1,
};
const EXTINCT: AdministrativeUnit = {
  code: 'A04003004',
  name: 'Vicepresidencia Economica, de Promoció Empresarial I D’Ocupació',
  parentCode: 'A04003003',
  level: 2,
  state: { code: 'E', name: 'Extingida' },
  version: 3,
};

describe('AdministrativeUnitsTable', () => {
  let fixture: ComponentFixture<AdministrativeUnitsTable>;
  const root = () => fixture.nativeElement as HTMLElement;
  const rows = () => [...root().querySelectorAll<HTMLTableRowElement>('.p-datatable-tbody > tr')];
  const headers = () =>
    [...root().querySelectorAll('thead th')].map((cell) => cell.textContent?.trim());

  function render(
    items: AdministrativeUnit[],
    options: { isLoading?: boolean; isInitialLoading?: boolean } = {},
  ) {
    fixture.componentRef.setInput('itemsList', { items, total: items.length });
    fixture.componentRef.setInput('isLoading', options.isLoading ?? false);
    fixture.componentRef.setInput('isInitialLoading', options.isInitialLoading ?? false);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdministrativeUnitsTable],
    }).compileComponents();
    fixture = TestBed.createComponent(AdministrativeUnitsTable);
    fixture.componentRef.setInput('columns', ADMINISTRATIVE_UNITS_TABLE_COLUMNS);
    render([ROOT, EXTINCT]);
  });

  it('renders every column of a unit, with its version and level read as words', () => {
    const cells = (row: Element) =>
      [...row.querySelectorAll('td')].map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim());
    const codeCell = rows()[0].querySelector('td')!;

    expect(headers()).toEqual(['Codi', 'Denominació', 'Estat', 'Nivell', 'Unitat superior']);
    expect(cells(rows()[0]).slice(1)).toEqual([
      'Govern de les Illes Balears',
      'Vigent',
      '1',
      'A99999999',
    ]);
    expect(codeCell.textContent).toContain('A04003003');
    expect(codeCell.querySelector('.administrative-units-table__version')?.textContent).toBe('v1');
    expect(
      codeCell.querySelector('.administrative-units-table__version')?.getAttribute('aria-hidden'),
    ).toBe('true');
    expect([...codeCell.querySelectorAll('.sr-only')].map((text) => text.textContent)).toEqual([
      'versió 1',
      'nivell 1',
    ]);
  });

  describe('tree', () => {
    const LEAF: AdministrativeUnit = {
      ...EXTINCT,
      code: 'A04003999',
      name: 'Servei',
      parentCode: EXTINCT.code,
      level: 3,
    };
    const toggle = (row: Element) => row.querySelector<HTMLButtonElement>('button');
    const shown = () =>
      rows().map((row) => [row.textContent?.match(/A\d{8}/)?.[0], row.dataset['depth']]);

    function press(button: HTMLButtonElement): void {
      button.click();
      fixture.detectChanges();
    }

    beforeEach(() => render([LEAF, EXTINCT, ROOT]));

    it('hangs each unit from its superior unit, with the roots expanded and indented by depth', () => {
      expect(shown()).toEqual([
        ['A04003003', '0'],
        ['A04003004', '1'],
      ]);
      expect(toggle(rows()[0])?.getAttribute('aria-expanded')).toBe('true');
      expect(toggle(rows()[0])?.getAttribute('aria-label')).toBe(
        'Unitats dependents de Govern de les Illes Balears',
      );
      expect(toggle(rows()[1])?.getAttribute('aria-expanded')).toBe('false');
      expect(
        rows()[1].querySelector<HTMLElement>('.administrative-units-tree-cell')?.style
          .paddingInlineStart,
      ).toBe('1.25rem');
    });

    it('unfolds and folds the children with the disclosure button of their unit', () => {
      press(toggle(rows()[1])!);
      expect(shown()).toEqual([
        ['A04003003', '0'],
        ['A04003004', '1'],
        ['A04003999', '2'],
      ]);
      expect(toggle(rows()[1])?.getAttribute('aria-expanded')).toBe('true');
      expect(toggle(rows()[2])).toBeNull();
      expect(rows()[2].querySelector('.administrative-units-tree-toggle-space')).not.toBeNull();

      press(toggle(rows()[0])!);
      expect(shown()).toEqual([['A04003003', '0']]);
      expect(toggle(rows()[0])?.getAttribute('aria-expanded')).toBe('false');
    });

    it('starts every new page again from its roots expanded', () => {
      press(toggle(rows()[0])!);
      render([EXTINCT, ROOT]);

      expect(shown()).toEqual([
        ['A04003003', '0'],
        ['A04003004', '1'],
      ]);
    });

    it('lists as roots the units whose superior unit is not on the page', () => {
      render([LEAF, ROOT]);

      expect(shown()).toEqual([
        ['A04003999', '0'],
        ['A04003003', '0'],
      ]);
      expect(rows().map(toggle)).toEqual([null, null]);
    });

    it('unfolds every unit with children from the toolbar, and then folds them all', () => {
      const table = fixture.componentInstance;
      expect(table.hasExpandableUnits()).toBe(true);
      expect(table.allExpanded()).toBe(false);

      table.toggleAll();
      fixture.detectChanges();
      expect(shown()).toEqual([
        ['A04003003', '0'],
        ['A04003004', '1'],
        ['A04003999', '2'],
      ]);
      expect(table.allExpanded()).toBe(true);

      table.toggleAll();
      fixture.detectChanges();
      expect(shown()).toEqual([['A04003003', '0']]);
      expect(toggle(rows()[0])?.getAttribute('aria-expanded')).toBe('false');
      expect(table.allExpanded()).toBe(false);
    });

    it('has nothing to unfold when no loaded unit has children', () => {
      render([LEAF]);

      expect(fixture.componentInstance.hasExpandableUnits()).toBe(false);
      expect(fixture.componentInstance.allExpanded()).toBe(false);
    });

    it('opens every unit with children when asked, as after a search, and folds them again', () => {
      fixture.componentRef.setInput('expandAll', true);
      fixture.detectChanges();

      expect(shown()).toEqual([
        ['A04003003', '0'],
        ['A04003004', '1'],
        ['A04003999', '2'],
      ]);
      expect(
        rows()
          .slice(0, 2)
          .map((row) => toggle(row)?.getAttribute('aria-expanded')),
      ).toEqual(['true', 'true']);

      press(toggle(rows()[1])!);
      expect(shown()).toEqual([
        ['A04003003', '0'],
        ['A04003004', '1'],
      ]);
    });
  });

  describe('whole tree', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('paged', false);
      const children: AdministrativeUnit[] = Array.from({ length: 30 }, (_, index) => ({
        ...EXTINCT,
        code: `U${index}`,
        parentCode: ROOT.code,
      }));
      fixture.componentRef.setInput('itemsList', { items: [ROOT, ...children], total: 31 });
      fixture.detectChanges();
    });

    it('shows every unit it gets, with no paginator', () => {
      const toggleRoot = rows()[0].querySelector<HTMLButtonElement>('button')!;
      expect(toggleRoot.getAttribute('aria-expanded')).toBe('true');
      expect(rows()).toHaveLength(31);
      expect(fixture.debugElement.query(By.directive(Paginator))).toBeNull();
      expect(root().querySelector('.p-paginator')).toBeNull();
    });

    it('leaves the columns unsortable, as the tree comes sorted by name', () => {
      expect(
        root().querySelectorAll('thead th[pSortableColumn], thead th.p-datatable-sortable-column'),
      ).toHaveLength(0);
      expect(
        [...root().querySelectorAll('thead th')].map((cell) => cell.textContent?.trim()),
      ).toEqual(['Codi', 'Denominació', 'Estat', 'Nivell', 'Unitat superior']);
    });
  });

  it('shows the back-end state text, green only for the valid units', () => {
    const tag = (row: Element) => row.querySelector('.invai-status-tag');

    expect(tag(rows()[0])?.classList).toContain('invai-status-tag--active');
    expect(tag(rows()[1])?.textContent?.trim()).toBe('Extingida');
    expect(tag(rows()[1])?.classList).not.toContain('invai-status-tag--active');

    render([
      { ...ROOT, state: { code: 'X', name: 'X' } },
      { ...ROOT, code: 'NOSTATE', state: null },
    ]);
    expect(tag(rows()[0])?.classList).not.toContain('invai-status-tag--active');
    expect(tag(rows()[1])).toBeNull();
  });

  it('is a striped read-only display: no hover, row activation or action column', () => {
    expect(root().querySelector('.p-datatable-striped')).not.toBeNull();
    expect(root().querySelector('.p-datatable-hoverable')).toBeNull();
    expect(
      root().querySelector('.invai-table-consultable-row, .invai-table-actions-column'),
    ).toBeNull();
    expect(rows()[0].getAttribute('tabindex')).toBeNull();
  });

  it('keeps the rows under a transparent busy layer while refreshing', () => {
    render([ROOT], { isLoading: true });

    const container = root().querySelector('.invai-table-loading-container');
    expect(container?.getAttribute('aria-busy')).toBe('true');
    expect(
      root().querySelector('.invai-table-loading-shield .invai-table-refresh-indicator'),
    ).not.toBeNull();
    expect(root().querySelector('.p-datatable-mask')).toBeNull();
    expect(rows()[0].textContent).toContain('A04003003');
  });

  it('shows skeleton rows only on the initial load, and an empty message across every column', () => {
    render([], { isLoading: true, isInitialLoading: true });
    expect(root().querySelectorAll('.invai-table-skeleton-row')).toHaveLength(10);
    expect(root().querySelector('.invai-table-refresh-indicator')).toBeNull();

    render([]);
    const empty = rows()[0].querySelector('td');
    expect(empty?.textContent?.trim()).toBe("No s'han trobat resultats");
    expect(empty?.getAttribute('colspan')).toBe(String(ADMINISTRATIVE_UNITS_TABLE_COLUMNS.length));
  });

  it('asks the owner to sort by the back-end field of a sortable column', () => {
    const events: TableLazyLoadEvent[] = [];
    fixture.componentInstance.onPageChange.subscribe((event) => events.push(event));

    const nameHeader = [...root().querySelectorAll<HTMLElement>('thead th')][1];
    nameHeader.click();
    fixture.detectChanges();

    expect(events.at(-1)).toMatchObject({ sortField: 'name', sortOrder: 1, first: 0 });
    expect(
      root().querySelectorAll('thead th[pSortableColumn], thead th.p-datatable-sortable-column'),
    ).toHaveLength(4);
  });

  it('pages by the rows its owner sets, up to 1000 per page', () => {
    const paginator = () =>
      fixture.debugElement.query(By.directive(Paginator)).componentInstance as Paginator;
    const report = () => root().querySelector('.p-paginator-current')?.textContent?.trim();

    fixture.componentRef.setInput('rows', 1000);
    fixture.componentRef.setInput('itemsList', {
      items: Array.from({ length: 30 }, (_, index) => ({ ...ROOT, code: `U${index}` })),
      total: 1500,
    });
    fixture.detectChanges();

    expect(paginator().rowsPerPageItems?.map((item) => item.value)).toEqual([
      10, 20, 50, 100, 1000,
    ]);
    expect(rows()).toHaveLength(30);
    expect(report()).toBe('Mostrant 1 a 1000 de 1500 registres');
  });

  describe('consultable', () => {
    let emitted: ActionParams<AdministrativeUnit>[];

    beforeEach(() => {
      emitted = [];
      fixture.componentInstance.onSelectAction.subscribe((action) => emitted.push(action));
      fixture.componentRef.setInput('consultable', true);
      fixture.detectChanges();
    });

    it('opens a unit by a single click or Enter, but not from its disclosure button', () => {
      expect(rows()[0].classList).toContain('invai-table-consultable-row');
      expect(rows()[0].getAttribute('tabindex')).toBe('0');
      expect(root().querySelector('.p-datatable-hoverable')).not.toBeNull();

      rows()[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      rows()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      rows()[0].querySelector<HTMLButtonElement>('.administrative-units-tree-cell button')!.click();

      expect(emitted).toEqual([
        { action: AdministrativeUnitTableAction.View, params: ROOT },
        { action: AdministrativeUnitTableAction.View, params: EXTINCT },
      ]);
    });

    it('groups the consultation in an actions menu named after the unit', () => {
      const trigger = rows()[1].querySelector<HTMLButtonElement>(
        '.invai-table-actions-column button',
      )!;
      const table = fixture.componentInstance as unknown as {
        openActionsMenu: (event: Event, unit: AdministrativeUnit, menu: Menu) => void;
        rowActions: MenuItem[];
      };

      expect(trigger.getAttribute('aria-label')).toBe(`Obrir les accions de ${EXTINCT.name}`);
      expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(headers().at(-1)).toBe('Accions');

      table.openActionsMenu(new Event('click'), EXTINCT, { toggle: vi.fn() } as unknown as Menu);
      table.rowActions.forEach((item) => (item.command as () => void)());

      expect(table.rowActions.map((item) => item.label)).toEqual(['Consulta']);
      expect(emitted).toEqual([{ action: AdministrativeUnitTableAction.View, params: EXTINCT }]);
    });

    it('spans the empty message over the actions column too', () => {
      render([]);

      expect(rows()[0].querySelector('td')?.getAttribute('colspan')).toBe(
        String(ADMINISTRATIVE_UNITS_TABLE_COLUMNS.length + 1),
      );
    });
  });
});
