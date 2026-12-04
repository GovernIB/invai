import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { BreadcrumbService } from '@core/components/breadcrumbs/breadcrumb.service';
import { SpringPage } from '@models/page.model';
import { MessageService } from 'primeng/api';
import { of, Subject, throwError } from 'rxjs';

import {
  AdministrativeUnitSync,
  AdministrativeUnitSyncDifference,
  AdministrativeUnitSyncDifferenceField,
  AdministrativeUnitSyncDifferenceType,
  AdministrativeUnitSyncResult,
  AdministrativeUnitSyncType,
} from '../../administrative-units.model';
import { AdministrativeUnitsService } from '../../services/administrative-units.service';
import { AdministrativeUnitSyncDifferencesTable } from '../../components/administrative-unit-sync-differences-table/administrative-unit-sync-differences-table';
import { AdministrativeUnitsSyncPage } from './administrative-units-sync';
import {
  ADMINISTRATIVE_UNITS_SYNC_RESOLVE_KEY,
  AdministrativeUnitsSyncResolvedData,
} from './administrative-units-sync.resolver';

class ResizeObserverMock implements ResizeObserver {
  disconnect(): void {}
  observe(): void {}
  unobserve(): void {}
}

globalThis.ResizeObserver ??= ResizeObserverMock;

const LAST: AdministrativeUnitSync = {
  id: 7,
  type: AdministrativeUnitSyncType.AUTOMATED,
  startedAt: '2026-11-26T03:00:00',
  finishedAt: '2026-11-26T03:00:25',
  result: AdministrativeUnitSyncResult.OK,
  failureReason: null,
  addedCount: 1,
  modifiedCount: 2,
  removedCount: 0,
  executedBy: 'SYSTEM',
};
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

const page = (content: AdministrativeUnitSyncDifference[], totalElements = content.length) =>
  ({ content, totalElements }) as SpringPage<AdministrativeUnitSyncDifference>;
const data = (
  overrides: Partial<AdministrativeUnitsSyncResolvedData> = {},
): AdministrativeUnitsSyncResolvedData => ({
  last: LAST,
  lastLoadFailed: false,
  differences: page([ADDED, RENAMED], 3),
  differencesLoadFailed: false,
  ...overrides,
});
const badRequest = (message: string) =>
  new HttpErrorResponse({ status: 400, error: { error: 'Error', message } });

// The page as it is rendered: blue frame with its action, and the route data of its resolver.
describe('AdministrativeUnitsSyncPage', () => {
  let fixture: ComponentFixture<AdministrativeUnitsSyncPage>;
  let component: AdministrativeUnitsSyncPage;
  let messageService: MessageService;
  const synchronize = vi.fn();
  const getLastSync = vi.fn();
  const getSyncDifferences = vi.fn();
  const setCustomBreadcrumbs = vi.fn();
  const clearBreadcrumbs = vi.fn();

  const root = () => fixture.nativeElement as HTMLElement;
  const text = (element: Element | null | undefined) =>
    element?.textContent?.replace(/\s+/g, ' ').trim();
  const fields = () =>
    [...root().querySelectorAll('dt')].map((term) => [text(term), text(term.nextElementSibling)]);
  const syncButton = () =>
    root().querySelector<HTMLButtonElement>(
      '.section-container__header app-section-actions button',
    )!;
  const differencesTable = () =>
    fixture.debugElement.query(By.directive(AdministrativeUnitSyncDifferencesTable))
      ?.componentInstance as AdministrativeUnitSyncDifferencesTable | undefined;
  const filters = () =>
    (component as unknown as { filtersForm: AdministrativeUnitsSyncPage['filtersForm'] })
      .filtersForm;
  const status = () => root().querySelector('[role="status"]');

  async function render(resolved: AdministrativeUnitsSyncResolvedData): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [AdministrativeUnitsSyncPage],
      providers: [
        MessageService,
        {
          provide: AdministrativeUnitsService,
          useValue: { synchronize, getLastSync, getSyncDifferences },
        },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { [ADMINISTRATIVE_UNITS_SYNC_RESOLVE_KEY]: resolved } } },
        },
        { provide: Router, useValue: { navigate: vi.fn() } },
        {
          provide: BreadcrumbService,
          useValue: { setCustomBreadcrumbs, clear: clearBreadcrumbs },
        },
      ],
    }).compileComponents();

    messageService = TestBed.inject(MessageService);
    vi.spyOn(messageService, 'add');
    fixture = TestBed.createComponent(AdministrativeUnitsSyncPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  function click(element: HTMLElement): void {
    element.click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    synchronize.mockReset();
    getLastSync.mockReset();
    getSyncDifferences.mockReset().mockReturnValue(of(page([RENAMED])));
    setCustomBreadcrumbs.mockReset();
    clearBreadcrumbs.mockReset();
  });

  it('shows the last run and the first page of its changes, resolved with the page', async () => {
    await render(data());

    expect([...root().querySelectorAll('h1')].map(text)).toEqual(['Sincronització amb DIR3CAIB']);
    expect([...root().querySelectorAll('h2')].map(text)).toEqual([
      'Última sincronització',
      "Canvis de l'última sincronització",
    ]);
    expect(fields()).toEqual([
      ['Inici', '26/11/2026 03:00:00'],
      ['Fi', '26/11/2026 03:00:25'],
      ['Resultat', 'Correcta'],
      ['Unitats afegides', '1'],
      ['Unitats modificades', '2'],
      ['Unitats eliminades', '0'],
      ['Tipus', 'Automàtica'],
      ['Llançada per', 'SYSTEM'],
    ]);
    expect(root().querySelector('dd .invai-status-tag--active')).not.toBeNull();
    expect(differencesTable()?.itemsList()).toEqual({ items: [ADDED, RENAMED], total: 3 });
    expect(getSyncDifferences).not.toHaveBeenCalled();
    expect(text(syncButton())).toBe('Sincronitzar ara');
  });

  it('hangs from the list of units in the breadcrumb, and gives it back when it leaves', async () => {
    await render(data());

    expect(setCustomBreadcrumbs).toHaveBeenCalledExactlyOnceWith([
      { label: 'Manteniments', routerLink: ['/', 'manteniments'] },
      { label: 'Ut. Orgànica', routerLink: ['/', 'manteniments', 'unitats-organiques'] },
      { label: 'Sincronització' },
    ]);
    fixture.destroy();
    expect(clearBreadcrumbs).toHaveBeenCalledTimes(1);
  });

  it('tells there is no run yet, with no changes to list', async () => {
    await render(data({ last: null, differences: null }));

    expect(text(root().querySelector('.administrative-units-sync__text'))).toBe(
      "Encara no s'ha fet cap sincronització.",
    );
    expect(root().querySelector('dl')).toBeNull();
    expect(differencesTable()).toBeUndefined();
  });

  it('shows why the last run failed, with no counts or changes', async () => {
    await render(
      data({
        last: {
          ...LAST,
          type: AdministrativeUnitSyncType.MANUAL,
          result: AdministrativeUnitSyncResult.KO,
          failureReason: 'DIR3CAIB could not be queried',
          addedCount: null,
          modifiedCount: null,
          removedCount: null,
          executedBy: 'u12345',
        },
        differences: null,
      }),
    );

    expect(fields()).toEqual([
      ['Inici', '26/11/2026 03:00:00'],
      ['Fi', '26/11/2026 03:00:25'],
      ['Resultat', 'Fallida'],
      ['Motiu', 'DIR3CAIB could not be queried'],
      ['Tipus', 'Manual'],
      ['Llançada per', 'u12345'],
    ]);
    expect(root().querySelector('dd .invai-status-tag--active')).toBeNull();
    expect(differencesTable()).toBeUndefined();
  });

  it('shows a running run without an end or counts', async () => {
    await render(
      data({
        last: { ...LAST, finishedAt: null, result: AdministrativeUnitSyncResult.RUNNING },
        differences: null,
      }),
    );

    expect(fields().map(([term]) => term)).toEqual(['Inici', 'Resultat', 'Tipus', 'Llançada per']);
    expect(fields()[1]).toEqual(['Resultat', 'En curs']);
    expect(differencesTable()).toBeUndefined();
  });

  it('tells a run found nothing to change instead of listing an empty table', async () => {
    await render(
      data({
        last: { ...LAST, addedCount: 0, modifiedCount: 0, removedCount: 0 },
        differences: null,
      }),
    );

    expect(text(root().querySelector('.administrative-units-sync__text'))).toBe(
      'La sincronització no ha trobat cap canvi.',
    );
    expect(differencesTable()).toBeUndefined();
  });

  it('says so in place when the last run could not be loaded', async () => {
    await render(data({ last: null, lastLoadFailed: true, differences: null }));

    expect(text(root().querySelector('.administrative-units-sync__notice'))).toBe(
      "No s'ha pogut consultar l'última sincronització.",
    );
    expect(
      root().querySelector('.administrative-units-sync__notice i')?.getAttribute('aria-hidden'),
    ).toBe('true');
    expect(messageService.add).not.toHaveBeenCalled();
  });

  it('reports changes the resolver could not load, keeping the run in sight', async () => {
    await render(data({ differences: null, differencesLoadFailed: true }));

    expect(fields()[0]).toEqual(['Inici', '26/11/2026 03:00:00']);
    expect(messageService.add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        detail: "No s'han pogut carregar els canvis de la sincronització.",
      }),
    );
    expect(differencesTable()?.itemsList()).toEqual({ items: [], total: 0 });
  });

  describe('synchronizing by hand', () => {
    const FINISHED: AdministrativeUnitSync = {
      ...LAST,
      id: 8,
      type: AdministrativeUnitSyncType.MANUAL,
      startedAt: '2026-11-26T11:00:00',
      finishedAt: '2026-11-26T11:00:30',
      addedCount: 0,
      modifiedCount: 1,
      removedCount: 3,
      executedBy: 'u12345',
    };

    it('waits for the run with a busy button, announced once, and refuses a second click', async () => {
      const response = new Subject<AdministrativeUnitSync>();
      synchronize.mockReturnValue(response);
      await render(data());
      expect(text(status())).toBe('');

      click(syncButton());
      click(syncButton());

      expect(synchronize).toHaveBeenCalledTimes(1);
      expect(syncButton().disabled).toBe(true);
      expect(syncButton().querySelector('.p-button-loading-icon.pi-spin.pi-sync')).not.toBeNull();
      expect(text(syncButton())).toContain('Sincronitzant…');
      expect(text(status())).toBe(
        'Sincronitzant les unitats orgàniques amb DIR3CAIB. Pot tardar uns segons.',
      );

      response.next(FINISHED);
      response.complete();
      fixture.detectChanges();

      expect(syncButton().disabled).toBe(false);
      expect(text(status())).toBe('');
    });

    it('shows the finished run and its changes from the first page', async () => {
      synchronize.mockReturnValue(of(FINISHED));
      await render(data());
      filters().controls.type.setValue(AdministrativeUnitSyncDifferenceType.ADDED);
      differencesTable()!.onPageChange.emit({ first: 10, rows: 10 });

      click(syncButton());

      expect(fields()[0]).toEqual(['Inici', '26/11/2026 11:00:00']);
      expect(getSyncDifferences).toHaveBeenLastCalledWith(8, {
        page: 0,
        size: 10,
        sort: undefined,
        type: undefined,
      });
      expect(filters().getRawValue()).toEqual({ type: null });
      expect(differencesTable()?.first()).toBe(0);
      expect(differencesTable()?.itemsList()).toEqual({ items: [RENAMED], total: 1 });
      expect(messageService.add).toHaveBeenCalledWith({
        severity: 'success',
        summary: 'Sincronització completada',
        detail: 'Unitats afegides: 0. Modificades: 1. Eliminades: 3.',
      });
    });

    it('leaves a refused run to the server error dialog and shows the run it registered', async () => {
      const failed = {
        ...FINISHED,
        result: AdministrativeUnitSyncResult.KO,
        failureReason: 'DIR3CAIB could not be queried',
        addedCount: null,
        modifiedCount: null,
        removedCount: null,
      };
      synchronize.mockReturnValue(throwError(() => badRequest('No disponible')));
      getLastSync.mockReturnValue(of(failed));
      await render(data());

      click(syncButton());

      expect(messageService.add).not.toHaveBeenCalled();
      expect(getLastSync).toHaveBeenCalledTimes(1);
      expect(fields()).toContainEqual(['Motiu', 'DIR3CAIB could not be queried']);
      expect(differencesTable()).toBeUndefined();
      expect(syncButton().disabled).toBe(false);
    });

    it('reports a run that failed without a message of its own', async () => {
      synchronize.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 504 })));
      getLastSync.mockReturnValue(of(LAST));
      await render(data());

      click(syncButton());

      expect(messageService.add).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: 'error',
          detail: "No s'han pogut sincronitzar les unitats orgàniques.",
        }),
      );
      expect(getLastSync).toHaveBeenCalledTimes(1);
    });
  });

  describe('changes of the last run', () => {
    it('filters them by kind from the first page, keeping the server order', async () => {
      await render(data());
      const toggle = root().querySelector<HTMLButtonElement>(
        'app-section-actions button[aria-label="Filtres dels canvis"]',
      )!;
      expect(toggle).not.toBeNull();
      expect(
        root().querySelector('app-administrative-unit-sync-difference-filters-form'),
      ).toBeNull();

      click(toggle);
      expect(
        root()
          .querySelector('label[for="administrative-unit-sync-differences-filter-type"]')
          ?.textContent?.trim(),
      ).toBe('Tipus de canvi');
      filters().controls.type.setValue(AdministrativeUnitSyncDifferenceType.MODIFIED);
      const search = [
        ...root().querySelectorAll<HTMLButtonElement>('app-search-filters button'),
      ].find((button) => button.textContent?.includes('Cerca'))!;
      click(search);

      expect(getSyncDifferences).toHaveBeenLastCalledWith(7, {
        page: 0,
        size: 10,
        sort: undefined,
        type: AdministrativeUnitSyncDifferenceType.MODIFIED,
      });
      expect(component.selectedFilters()).toBe(1);
    });

    it('shows the applied kind as a chip that takes it out from the first page', async () => {
      await render(data());
      const chips = () => [...root().querySelectorAll('.active-filters__chip')].map(text);
      expect(chips()).toEqual([]);

      filters().controls.type.setValue(AdministrativeUnitSyncDifferenceType.MODIFIED);
      (component as unknown as { onFilterSearch(): void }).onFilterSearch();
      fixture.detectChanges();
      expect(chips()).toEqual(['Tipus de canvi: Modificada']);
      differencesTable()!.onPageChange.emit({ first: 10, rows: 10 });
      fixture.detectChanges();

      click(
        root().querySelector<HTMLButtonElement>(
          'button[aria-label="Treu el filtre Tipus de canvi: Modificada"]',
        )!,
      );

      expect(filters().controls.type.value).toBeNull();
      expect(getSyncDifferences).toHaveBeenLastCalledWith(
        7,
        expect.objectContaining({ page: 0, type: undefined }),
      );
      expect(differencesTable()!.first()).toBe(0);
      expect(chips()).toEqual([]);
    });

    it('pages and sorts on the server, and reports a page that failed', async () => {
      await render(data());

      differencesTable()!.onPageChange.emit({
        first: 10,
        rows: 10,
        sortField: 'unitCode',
        sortOrder: -1,
      });
      fixture.detectChanges();
      expect(getSyncDifferences).toHaveBeenLastCalledWith(7, {
        page: 1,
        size: 10,
        sort: 'unitCode,desc',
        type: undefined,
      });
      expect(differencesTable()?.first()).toBe(10);

      getSyncDifferences.mockReturnValue(throwError(() => new Error('down')));
      differencesTable()!.onPageChange.emit({ first: 0, rows: 10 });
      fixture.detectChanges();
      expect(differencesTable()?.itemsList()).toEqual({ items: [], total: 0 });
      expect(component.isLoading()).toBe(false);
      expect(messageService.add).toHaveBeenCalledWith(
        expect.objectContaining({
          detail: "No s'han pogut carregar els canvis de la sincronització.",
        }),
      );
    });
  });
});
