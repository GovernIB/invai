import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { provideUserPermissions } from '@core/auth/user-permissions.testing';
import { SpringPage } from '@models/page.model';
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

const page = (content: AdministrativeUnit[], totalElements = content.length) =>
  ({ content, totalElements }) as SpringPage<AdministrativeUnit>;

// The page as it is rendered: blue frame, filters and table, with the route data of its resolver.
describe('AdministrativeUnitsList', () => {
  let fixture: ComponentFixture<AdministrativeUnitsList>;
  let component: AdministrativeUnitsList;
  let messageService: MessageService;
  const getPage = vi.fn();
  const getTree = vi.fn();
  const synchronize = vi.fn();
  const navigate = vi.fn();

  const root = () => fixture.nativeElement as HTMLElement;
  const headers = () =>
    [...root().querySelectorAll('thead th')].map((cell) => cell.textContent?.trim());
  const rows = () => root().querySelectorAll('.p-datatable-tbody > tr');
  // By its name: the expand-all button comes first in the same toolbar.
  const filtersToggle = () =>
    root().querySelector<HTMLButtonElement>(
      '.section-container__header button[aria-label^="Mostra o amaga els filtres"]',
    )!;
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
    resolved: Omit<AdministrativeUnitsListResolvedData, 'sync' | 'tree'> &
      Partial<Pick<AdministrativeUnitsListResolvedData, 'sync' | 'tree'>>,
    superUser = false,
  ): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [AdministrativeUnitsList],
      providers: [
        MessageService,
        provideUserPermissions({ superUser }),
        { provide: AdministrativeUnitsService, useValue: { getPage, getTree, synchronize } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: {
                [ADMINISTRATIVE_UNITS_LIST_RESOLVE_KEY]: { sync: null, tree: null, ...resolved },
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

  const lastRequest = () => getPage.mock.lastCall?.[0];

  beforeEach(() => {
    getPage.mockReset().mockReturnValue(of(page([CHILD])));
    getTree.mockReset().mockReturnValue(of([]));
    synchronize.mockReset();
    navigate.mockReset();
  });

  it('shows the resolved valid units under the page title without requesting them again', async () => {
    await render({ page: page([ROOT, CHILD], 25), unitsLoadFailed: false });

    expect(getPage).not.toHaveBeenCalled();
    expect(root().querySelector('h1')?.textContent?.trim()).toBe('Unitats orgàniques');
    expect(rows()).toHaveLength(2);
    expect(component.itemsList()).toEqual({ items: [ROOT, CHILD], total: 25 });
    expect(root().querySelector('.invai-table-loading-container')?.getAttribute('aria-busy')).toBe(
      'false',
    );
    expect(root().querySelector('.p-datatable-mask')).toBeNull();
  });

  it('opens with the filters closed, on the valid units, and the state column hidden', async () => {
    await render({ page: page([ROOT]), unitsLoadFailed: false });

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
    expect(headers()).toEqual(['Codi', 'Denominació']);
    expect(root().querySelector('app-section-actions')?.textContent).not.toContain('Exporta');
  });

  it('searches the text and state from the first page, root included', async () => {
    await render({ page: page([ROOT]), unitsLoadFailed: false });

    filters().controls.search.setValue('  salut ');
    click(button('Cerca'));

    expect(lastRequest()).toEqual({
      page: 0,
      size: 10,
      sort: undefined,
      search: 'salut',
      state: AdministrativeUnitStateCode.VALID,
      minLevel: 1,
    });
    expect(component.itemsList()).toEqual({ items: [CHILD], total: 1 });
  });

  it('lists every state and shows the state column once the state filter is cleared', async () => {
    await render({ page: page([ROOT]), unitsLoadFailed: false });

    filters().controls.status.setValue(null);
    expect(getPage).not.toHaveBeenCalled();
    click(button('Cerca'));

    expect(lastRequest()).toMatchObject({ state: undefined, minLevel: 1 });
    expect(headers()).toEqual(['Codi', 'Denominació', 'Estat']);
  });

  it('resets to the valid units without a text search', async () => {
    await render({ page: page([ROOT]), unitsLoadFailed: false });
    filters().setValue({ search: 'bit', status: null });
    click(button('Cerca'));

    click(button('Neteja'));

    expect(filters().getRawValue()).toEqual({
      search: null,
      status: AdministrativeUnitStateCode.VALID,
    });
    expect(lastRequest()).toMatchObject({
      page: 0,
      search: undefined,
      state: AdministrativeUnitStateCode.VALID,
    });
    expect(headers()).toEqual(['Codi', 'Denominació']);
  });

  it('pages and sorts with the applied filters, not with pending edits', async () => {
    await render({ page: page([ROOT], 25), unitsLoadFailed: false });

    filters().controls.search.setValue('not applied yet');
    table().onPageChange.emit({ first: 10, rows: 10, sortField: 'name', sortOrder: -1 });
    fixture.detectChanges();

    expect(lastRequest()).toEqual({
      page: 1,
      size: 10,
      sort: 'name,desc',
      search: undefined,
      state: AdministrativeUnitStateCode.VALID,
      minLevel: 1,
    });
    expect(table().first()).toBe(10);
  });

  describe('applied filter chips', () => {
    const chips = () =>
      [...root().querySelectorAll('.active-filters__chip')].map((chip) =>
        chip.textContent?.replace(/\s+/g, ' ').trim(),
      );
    const removeButton = (filter: string) =>
      root().querySelector<HTMLButtonElement>(`button[aria-label="Treu el filtre ${filter}"]`)!;

    it('shows the valid state applied from the start, and the search once applied', async () => {
      await render({ page: page([ROOT]), unitsLoadFailed: false });

      expect(chips()).toEqual(['Estat: Vigent']);

      filters().controls.search.setValue(' bit ');
      expect(chips()).toEqual(['Estat: Vigent']);
      click(button('Cerca'));

      expect(chips()).toEqual(['Nom o codi: bit', 'Estat: Vigent']);
    });

    it('takes the state out to list every state, with the state column', async () => {
      await render({ page: page([ROOT]), unitsLoadFailed: false });

      click(removeButton('Estat: Vigent'));

      expect(filters().controls.status.value).toBeNull();
      expect(lastRequest()).toMatchObject({ page: 0, state: undefined, minLevel: 1 });
      expect(headers()).toEqual(['Codi', 'Denominació', 'Estat']);
      expect(chips()).toEqual([]);
      expect(component.selectedFilters()).toBe(0);
    });

    it('takes the search out from the first page, keeping the state', async () => {
      await render({ page: page([ROOT], 120), unitsLoadFailed: false });
      filters().controls.search.setValue('bit');
      click(button('Cerca'));
      table().onPageChange.emit({ first: 20, rows: 10 });
      fixture.detectChanges();

      click(removeButton('Nom o codi: bit'));

      expect(filters().controls.search.value).toBeNull();
      expect(lastRequest()).toMatchObject({
        page: 0,
        search: undefined,
        state: AdministrativeUnitStateCode.VALID,
      });
      expect(table().first()).toBe(0);
      expect(chips()).toEqual(['Estat: Vigent']);
    });
  });

  describe('rows per page', () => {
    it('has no page size field among the filters', async () => {
      await render({ page: page([ROOT]), unitsLoadFailed: false });
      click(filtersToggle());

      expect(root().querySelector('#administrative-units-filter-page-size')).toBeNull();
      expect(
        root().querySelector('app-administrative-unit-filters-form')?.textContent,
      ).not.toContain('Registres per pàgina');
      expect(table().rows()).toBe(10);
    });

    it('keeps the paginator choice when searching again, and goes back to 10 on reset', async () => {
      await render({ page: page([ROOT], 1500), unitsLoadFailed: false });

      table().onPageChange.emit({ first: 1000, rows: 1000 });
      fixture.detectChanges();
      expect(lastRequest()).toMatchObject({ page: 1, size: 1000 });
      expect(table().rows()).toBe(1000);

      click(button('Cerca'));
      expect(lastRequest()).toMatchObject({ page: 0, size: 1000 });
      expect(table().first()).toBe(0);

      click(button('Neteja'));
      expect(lastRequest()).toMatchObject({ page: 0, size: 10 });
      expect(table().rows()).toBe(10);
    });
  });

  it('opens the detail of a unit only for superusers', async () => {
    await render({ page: page([ROOT, CHILD]), unitsLoadFailed: false }, true);

    expect(rows()[0].classList).toContain('invai-table-consultable-row');
    table().onSelectAction.emit({ action: AdministrativeUnitTableAction.View, params: CHILD });

    expect(navigate).toHaveBeenCalledExactlyOnceWith(['A04019281'], {
      relativeTo: TestBed.inject(ActivatedRoute),
    });
  });

  it('keeps the units read-only for the other roles', async () => {
    await render({ page: page([ROOT, CHILD]), unitsLoadFailed: false });

    expect(table().consultable()).toBe(false);
    expect(
      root().querySelector('.invai-table-consultable-row, .invai-table-actions-column'),
    ).toBeNull();
    table().onSelectAction.emit({ action: AdministrativeUnitTableAction.View, params: CHILD });
    expect(navigate).not.toHaveBeenCalled();
  });

  it('reports a page the resolver could not load', async () => {
    await render({ page: null, unitsLoadFailed: true });

    expect(component.itemsList()).toEqual({ items: [], total: 0 });
    expect(messageService.add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        detail: "No s'han pogut carregar les unitats orgàniques.",
      }),
    );
  });

  describe('whole tree for superusers', () => {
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
    const codes = () => [...rows()].map((row) => row.textContent?.match(/A\d{8}/)?.[0]);

    it('unfolds and folds every unit from the toolbar of the page frame', async () => {
      await render({ page: null, tree: TREE, unitsLoadFailed: false }, true);
      const expandAll = () =>
        root().querySelector<HTMLButtonElement>(
          '.section-container__header app-expand-all-button button',
        )!;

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
      await render({ page: null, tree: [{ ...ROOT, children: [] }], unitsLoadFailed: false }, true);

      expect(
        root().querySelector<HTMLButtonElement>('app-expand-all-button button')?.disabled,
      ).toBe(true);
    });

    it('shows the resolved tree from the Govern with no paginator, asking for nothing', async () => {
      await render({ page: null, tree: TREE, unitsLoadFailed: false }, true);

      expect(getTree).not.toHaveBeenCalled();
      expect(getPage).not.toHaveBeenCalled();
      expect(table().paged()).toBe(false);
      expect(root().querySelector('.p-paginator')).toBeNull();
      expect(codes()).toEqual([ROOT.code, CHILD.code]);
      expect(component.itemsList()).toEqual({ items: [ROOT, CHILD, GRANDCHILD], total: 3 });
    });

    it('searches the whole tree and opens every unit so the matches are in sight', async () => {
      await render({ page: null, tree: TREE, unitsLoadFailed: false }, true);
      getTree.mockReturnValue(of(TREE));

      filters().controls.search.setValue('  sistemes ');
      click(button('Cerca'));

      expect(getTree).toHaveBeenCalledExactlyOnceWith({
        search: 'sistemes',
        state: AdministrativeUnitStateCode.VALID,
        minLevel: 1,
      });
      expect(getPage).not.toHaveBeenCalled();
      expect(table().expandAll()).toBe(true);
      expect(codes()).toEqual([ROOT.code, CHILD.code, GRANDCHILD.code]);
    });

    it('lists every state without the state filter, with only the top units open', async () => {
      await render({ page: null, tree: TREE, unitsLoadFailed: false }, true);
      getTree.mockReturnValue(of(TREE));

      filters().controls.status.setValue(null);
      click(button('Cerca'));

      expect(getTree).toHaveBeenLastCalledWith({
        search: undefined,
        state: undefined,
        minLevel: 1,
      });
      expect(table().expandAll()).toBe(false);
      // Superusers also get the actions column, to open a unit.
      expect(headers()).toEqual(['Codi', 'Denominació', 'Estat', 'Accions']);
    });

    it('reports a tree that could not be loaded, at first and when searching', async () => {
      await render({ page: null, tree: null, unitsLoadFailed: true }, true);
      expect(messageService.add).toHaveBeenCalledWith(
        expect.objectContaining({ detail: "No s'han pogut carregar les unitats orgàniques." }),
      );
      expect(component.itemsList()).toEqual({ items: [], total: 0 });

      getTree.mockReturnValue(throwError(() => new Error('down')));
      click(button('Cerca'));
      expect(messageService.add).toHaveBeenCalledTimes(2);
      expect(component.isLoading()).toBe(false);
    });

    it('keeps the paged list, with its paginator, for the other roles', async () => {
      await render({ page: page([ROOT, CHILD], 25), unitsLoadFailed: false });

      expect(table().paged()).toBe(true);
      expect(root().querySelector('.p-paginator')).not.toBeNull();
      click(button('Cerca'));
      expect(getPage).toHaveBeenCalledTimes(1);
      expect(getTree).not.toHaveBeenCalled();
    });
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
    const renderForSuperuser = () =>
      render(
        { page: page([ROOT]), unitsLoadFailed: false, sync: { last: LAST, loadFailed: false } },
        true,
      );

    it('explains it above the units, with the last run, for superusers', async () => {
      await render(
        { page: page([ROOT]), unitsLoadFailed: false, sync: { last: LAST, loadFailed: false } },
        true,
      );

      expect(summary()?.querySelector('h2')?.textContent?.trim()).toBe(
        'Sincronització amb DIR3CAIB',
      );
      expect(summary()?.textContent).toContain('26/11/2026 16:45');
      expect(
        summary()!.compareDocumentPosition(
          root().querySelector('app-administrative-units-table')!,
        ) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(root().querySelector('.section-container__header')?.textContent).not.toContain(
        'Sincronització',
      );
    });

    it('runs one while the icon spins, and opens its page once it ends', async () => {
      const response = new Subject<AdministrativeUnitSync>();
      synchronize.mockReturnValue(response);
      await renderForSuperuser();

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
      await renderForSuperuser();

      click(syncButton());

      expect(messageService.add).not.toHaveBeenCalled();
      expect(navigate).toHaveBeenCalledExactlyOnceWith(['sincronitzacio'], {
        relativeTo: TestBed.inject(ActivatedRoute),
      });
    });

    it('reports a run that failed without a message of its own, and opens its page', async () => {
      synchronize.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 504 })));
      await renderForSuperuser();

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
      await renderForSuperuser();

      click(syncButton());
      fixture.destroy();

      expect(navigate).not.toHaveBeenCalled();
    });

    it('says so when the last run could not be read', async () => {
      await render(
        { page: page([ROOT]), unitsLoadFailed: false, sync: { last: null, loadFailed: true } },
        true,
      );

      expect(summary()?.textContent).toContain("No s'ha pogut consultar l'última sincronització.");
    });

    it('is left out for the roles that cannot synchronize', async () => {
      await render({ page: page([ROOT]), unitsLoadFailed: false });

      expect(summary()).toBeNull();
    });
  });

  it('empties the table and reports a failed search', async () => {
    await render({ page: page([ROOT]), unitsLoadFailed: false });
    getPage.mockReturnValue(throwError(() => new Error('down')));

    click(button('Cerca'));

    expect(component.itemsList()).toEqual({ items: [], total: 0 });
    expect(component.isLoading()).toBe(false);
    expect(messageService.add).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }));
  });
});
