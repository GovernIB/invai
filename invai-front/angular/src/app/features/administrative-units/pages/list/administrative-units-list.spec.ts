import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';

import {
  AdministrativeUnit,
  AdministrativeUnitStateCode,
  AdministrativeUnitSync,
  AdministrativeUnitSyncResult,
  AdministrativeUnitSyncType,
  AdministrativeUnitTreeNode,
} from '../../administrative-units.model';
import {
  AdministrativeUnitsTable,
  AdministrativeUnitTableAction,
} from '../../components/administrative-units-table/administrative-units-table';
import { AdministrativeUnitsService } from '../../services/administrative-units.service';
import { AdministrativeUnitsList } from './administrative-units-list';
import {
  ADMINISTRATIVE_UNITS_LIST_RESOLVE_KEY,
  AdministrativeUnitsListResolvedData,
} from './administrative-units-list.resolver';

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
const CHILD: AdministrativeUnit = {
  ...ROOT,
  code: 'A04019281',
  name: 'Fundació Bit',
  parentCode: 'A04003003',
  level: 3,
};

const GRANDCHILD: AdministrativeUnit = {
  ...CHILD,
  code: 'A04019282',
  name: 'Servei de Sistemes',
  parentCode: CHILD.code,
  level: 4,
};
const TREE: AdministrativeUnitTreeNode[] = [
  { ...ROOT, children: [{ ...CHILD, children: [{ ...GRANDCHILD, children: [] }] }] },
];

// The tab as it is rendered: toolbar, filters and table, with the route data of its resolver.
describe('AdministrativeUnitsList', () => {
  let fixture: ComponentFixture<AdministrativeUnitsList>;
  let component: AdministrativeUnitsList;
  let messageService: MessageService;
  const getTree = vi.fn();
  const synchronize = vi.fn();
  const navigate = vi.fn();

  const root = () => fixture.nativeElement as HTMLElement;
  const headers = () =>
    [...root().querySelectorAll('thead th')].map((cell) => cell.textContent?.trim());
  const rows = () => root().querySelectorAll('.p-datatable-tbody > tr');
  const codes = () => [...rows()].map((row) => row.textContent?.match(/A\d{8}/)?.[0]);
  // By its name: the expand-all button comes first in the same toolbar.
  const filtersToggle = () =>
    root().querySelector<HTMLButtonElement>(
      'app-section-actions button[aria-label^="Mostra o amaga els filtres"]',
    )!;
  const expandAll = () =>
    root().querySelector<HTMLButtonElement>('app-section-actions app-expand-all-button button')!;
  // A button of the filters panel, opening the panel first: it starts closed.
  const button = (label: string) => {
    if (!root().querySelector('app-search-filters')) click(filtersToggle());
    return [...root().querySelectorAll<HTMLButtonElement>('app-search-filters button')].find(
      (element) => element.textContent?.includes(label),
    )!;
  };
  const filters = () =>
    (component as unknown as { filtersForm: AdministrativeUnitsList['filtersForm'] }).filtersForm;
  const table = () =>
    fixture.debugElement.query(By.directive(AdministrativeUnitsTable))
      .componentInstance as AdministrativeUnitsTable;

  async function render(
    resolved: Partial<AdministrativeUnitsListResolvedData> = {},
  ): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [AdministrativeUnitsList],
      providers: [
        MessageService,
        { provide: AdministrativeUnitsService, useValue: { getTree, synchronize } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: {
                [ADMINISTRATIVE_UNITS_LIST_RESOLVE_KEY]: {
                  tree: TREE,
                  unitsLoadFailed: false,
                  sync: { last: null, loadFailed: false },
                  ...resolved,
                } satisfies AdministrativeUnitsListResolvedData,
              },
            },
          },
        },
        { provide: Router, useValue: { navigate } },
      ],
    }).compileComponents();

    messageService = TestBed.inject(MessageService);
    vi.spyOn(messageService, 'add');
    fixture = TestBed.createComponent(AdministrativeUnitsList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  function click(element: HTMLElement): void {
    element.click();
    fixture.detectChanges();
  }

  const lastRequest = () => getTree.mock.lastCall?.[0];

  beforeEach(() => {
    getTree.mockReset().mockReturnValue(of(TREE));
    synchronize.mockReset();
    navigate.mockReset();
  });

  it('shows the resolved tree in its region, from the Govern, with no paginator, asking for nothing', async () => {
    await render();

    expect(getTree).not.toHaveBeenCalled();
    expect(root().querySelector('section')?.getAttribute('aria-label')).toBe('Unitats orgàniques');
    expect(codes()).toEqual([ROOT.code, CHILD.code]);
    expect(component.itemsList()).toEqual({ items: [ROOT, CHILD, GRANDCHILD], total: 3 });
    expect(root().querySelector('.p-paginator')).toBeNull();
    expect(root().querySelector('[psortablecolumn], p-sorticon')).toBeNull();
    expect(root().querySelector('.invai-table-loading-container')?.getAttribute('aria-busy')).toBe(
      'false',
    );
    expect(root().querySelector('.p-datatable-mask')).toBeNull();
  });

  it('opens with the filters closed, on the valid units, and the state column hidden', async () => {
    await render();

    expect(root().querySelector('app-administrative-unit-filters-form')).toBeNull();
    expect(filtersToggle().getAttribute('aria-expanded')).toBe('false');
    expect(component.selectedFilters()).toBe(1);

    click(filtersToggle());
    expect(filtersToggle().getAttribute('aria-expanded')).toBe('true');
    expect(root().querySelector('app-administrative-unit-filters-form')).not.toBeNull();
    expect(root().querySelector('#administrative-units-filter-search')).not.toBeNull();
    expect(
      root().querySelector('label[for="administrative-units-filter-status"]')?.textContent?.trim(),
    ).toBe('Estat');
    expect(filters().getRawValue()).toEqual({
      search: null,
      status: AdministrativeUnitStateCode.VALID,
    });
    expect(component.selectedFilters()).toBe(1);
    expect(headers()).toEqual(['Codi', 'Denominació', 'Accions']);
    expect(root().querySelector('app-section-actions')?.textContent).not.toContain('Exporta');
  });

  // A tab of the maintenances: their frame has the only blue header and the page title.
  it('has no frame of its own, and its toolbar comes before the filters and the table', async () => {
    await render();

    expect(root().querySelector('app-section-container, h1')).toBeNull();
    click(filtersToggle());
    const toolbar = root().querySelector('app-section-actions')!;
    for (const selector of ['app-search-filters', 'app-administrative-units-table']) {
      expect(
        toolbar.compareDocumentPosition(root().querySelector(selector)!) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  it('searches the whole tree and opens every unit so the matches are in sight', async () => {
    await render();

    filters().controls.search.setValue('  sistemes ');
    click(button('Cerca'));

    expect(getTree).toHaveBeenCalledExactlyOnceWith({
      search: 'sistemes',
      state: AdministrativeUnitStateCode.VALID,
      minLevel: 1,
    });
    expect(table().expandAll()).toBe(true);
    expect(codes()).toEqual([ROOT.code, CHILD.code, GRANDCHILD.code]);
  });

  it('lists every state without the state filter, with the state column and only the top units open', async () => {
    await render();

    filters().controls.status.setValue(null);
    expect(getTree).not.toHaveBeenCalled();
    click(button('Cerca'));

    expect(lastRequest()).toEqual({ search: undefined, state: undefined, minLevel: 1 });
    expect(table().expandAll()).toBe(false);
    expect(headers()).toEqual(['Codi', 'Denominació', 'Estat', 'Accions']);
  });

  it('resets to the valid units without a text search', async () => {
    await render();
    filters().setValue({ search: 'bit', status: null });
    click(button('Cerca'));

    click(button('Neteja'));

    expect(filters().getRawValue()).toEqual({
      search: null,
      status: AdministrativeUnitStateCode.VALID,
    });
    expect(lastRequest()).toEqual({
      search: undefined,
      state: AdministrativeUnitStateCode.VALID,
      minLevel: 1,
    });
    expect(table().expandAll()).toBe(false);
    expect(headers()).toEqual(['Codi', 'Denominació', 'Accions']);
  });

  describe('applied filter chips', () => {
    const chips = () =>
      [...root().querySelectorAll('.active-filters__chip')].map((chip) =>
        chip.textContent?.replace(/\s+/g, ' ').trim(),
      );
    const removeButton = (filter: string) =>
      root().querySelector<HTMLButtonElement>(`button[aria-label="Treu el filtre ${filter}"]`)!;

    it('shows the valid state applied from the start, and the search once applied', async () => {
      await render();

      expect(chips()).toEqual(['Estat: Vigent']);

      filters().controls.search.setValue(' bit ');
      expect(chips()).toEqual(['Estat: Vigent']);
      click(button('Cerca'));

      expect(chips()).toEqual(['Nom o codi: bit', 'Estat: Vigent']);
    });

    it('takes the state out to list every state, with the state column', async () => {
      await render();

      click(removeButton('Estat: Vigent'));

      expect(filters().controls.status.value).toBeNull();
      expect(lastRequest()).toEqual({ search: undefined, state: undefined, minLevel: 1 });
      expect(headers()).toEqual(['Codi', 'Denominació', 'Estat', 'Accions']);
      expect(chips()).toEqual([]);
      expect(component.selectedFilters()).toBe(0);
    });

    it('takes the search out, keeping the state, and folds the tree back', async () => {
      await render();
      filters().controls.search.setValue('bit');
      click(button('Cerca'));
      expect(table().expandAll()).toBe(true);

      click(removeButton('Nom o codi: bit'));

      expect(filters().controls.search.value).toBeNull();
      expect(lastRequest()).toEqual({
        search: undefined,
        state: AdministrativeUnitStateCode.VALID,
        minLevel: 1,
      });
      expect(table().expandAll()).toBe(false);
      expect(chips()).toEqual(['Estat: Vigent']);
    });
  });

  it('opens the detail of a unit', async () => {
    await render();

    expect(rows()[0].classList).toContain('invai-table-consultable-row');
    expect(rows()[0].getAttribute('tabindex')).toBe('0');
    table().onSelectAction.emit({ action: AdministrativeUnitTableAction.View, params: CHILD });

    expect(navigate).toHaveBeenCalledExactlyOnceWith(['A04019281'], {
      relativeTo: TestBed.inject(ActivatedRoute),
    });
  });

  it('unfolds and folds every unit from the toolbar', async () => {
    await render();

    expect(expandAll().getAttribute('aria-label')).toBe('Desplega totes les unitats orgàniques');
    expect(expandAll().disabled).toBe(false);
    expect(codes()).toEqual([ROOT.code, CHILD.code]);

    click(expandAll());
    expect(codes()).toEqual([ROOT.code, CHILD.code, GRANDCHILD.code]);
    expect(expandAll().getAttribute('aria-label')).toBe('Plega totes les unitats orgàniques');

    click(expandAll());
    expect(codes()).toEqual([ROOT.code]);
    expect(expandAll().getAttribute('aria-label')).toBe('Desplega totes les unitats orgàniques');
  });

  it('cannot unfold anything when no unit has children', async () => {
    await render({ tree: [{ ...ROOT, children: [] }] });

    expect(expandAll().disabled).toBe(true);
  });

  it('reports a tree that could not be loaded, at first and when searching', async () => {
    await render({ tree: null, unitsLoadFailed: true });
    expect(messageService.add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        detail: "No s'han pogut carregar les unitats orgàniques.",
      }),
    );
    expect(component.itemsList()).toEqual({ items: [], total: 0 });

    getTree.mockReturnValue(throwError(() => new Error('down')));
    click(button('Cerca'));
    expect(messageService.add).toHaveBeenCalledTimes(2);
    expect(component.isLoading()).toBe(false);
  });

  it('empties the table and reports a failed search', async () => {
    await render();
    getTree.mockReturnValue(throwError(() => new Error('down')));

    click(button('Cerca'));

    expect(component.itemsList()).toEqual({ items: [], total: 0 });
    expect(component.isLoading()).toBe(false);
    expect(messageService.add).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }));
  });

  describe('synchronization with DIR3CAIB', () => {
    const LAST: AdministrativeUnitSync = {
      id: 7,
      type: AdministrativeUnitSyncType.MANUAL,
      startedAt: '2026-11-26T16:45:12',
      finishedAt: '2026-11-26T16:45:40',
      result: AdministrativeUnitSyncResult.OK,
      failureReason: null,
      addedCount: 0,
      modifiedCount: 3,
      removedCount: 1,
      executedBy: 'u12345',
    };
    const summary = () => root().querySelector('app-administrative-units-sync-summary');
    const syncButton = () => summary()!.querySelector<HTMLButtonElement>('button')!;
    const renderWithLastRun = () => render({ sync: { last: LAST, loadFailed: false } });

    it('explains it above the units, with the last run', async () => {
      await renderWithLastRun();

      expect(summary()?.querySelector('h2')?.textContent?.trim()).toBe(
        'Sincronització amb DIR3CAIB',
      );
      expect(summary()?.textContent).toContain('26/11/2026 16:45');
      expect(
        summary()!.compareDocumentPosition(
          root().querySelector('app-administrative-units-table')!,
        ) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(root().querySelector('app-section-actions')?.textContent).not.toContain(
        'Sincronització',
      );
    });

    it('runs one while the icon spins, and opens its page once it ends', async () => {
      const response = new Subject<AdministrativeUnitSync>();
      synchronize.mockReturnValue(response);
      await renderWithLastRun();

      click(syncButton());
      click(syncButton());

      expect(synchronize).toHaveBeenCalledTimes(1);
      expect(syncButton().querySelector('.pi-spin.pi-sync')).not.toBeNull();
      expect(syncButton().disabled).toBe(true);
      expect(navigate).not.toHaveBeenCalled();

      response.next(LAST);
      response.complete();
      fixture.detectChanges();

      expect(messageService.add).toHaveBeenCalledWith({
        severity: 'success',
        summary: 'Sincronització completada',
        detail: 'Unitats afegides: 0. Modificades: 3. Eliminades: 1.',
      });
      expect(navigate).toHaveBeenCalledExactlyOnceWith(['sincronitzacio'], {
        relativeTo: TestBed.inject(ActivatedRoute),
      });
      expect(syncButton().querySelector('.pi-spin')).toBeNull();
    });

    it('opens its page after a refused run too, leaving the message to the server error dialog', async () => {
      synchronize.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({ status: 400, error: { error: 'Error', message: 'En curs' } }),
        ),
      );
      await renderWithLastRun();

      click(syncButton());

      expect(messageService.add).not.toHaveBeenCalled();
      expect(navigate).toHaveBeenCalledExactlyOnceWith(['sincronitzacio'], {
        relativeTo: TestBed.inject(ActivatedRoute),
      });
    });

    it('reports a run that failed without a message of its own, and opens its page', async () => {
      synchronize.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 504 })));
      await renderWithLastRun();

      click(syncButton());

      expect(messageService.add).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: 'error',
          detail: "No s'han pogut sincronitzar les unitats orgàniques.",
        }),
      );
      expect(navigate).toHaveBeenCalledTimes(1);
    });

    it('does not open the page when the list is left before the run ends', async () => {
      synchronize.mockReturnValue(new Subject<AdministrativeUnitSync>());
      await renderWithLastRun();

      click(syncButton());
      fixture.destroy();

      expect(navigate).not.toHaveBeenCalled();
    });

    it('says so when the last run could not be read', async () => {
      await render({ sync: { last: null, loadFailed: true } });

      expect(summary()?.textContent).toContain("No s'ha pogut consultar l'última sincronització.");
    });
  });
});
