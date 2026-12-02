import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { provideUserPermissions } from '@core/auth/user-permissions.testing';
import { SpringPage } from '@models/page.model';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';

import { routes } from '../../../../app.routes';
import {
  AdministrativeUnit,
  AdministrativeUnitStateCode,
  AdministrativeUnitSync,
  AdministrativeUnitSyncResult,
  AdministrativeUnitSyncType,
  AdministrativeUnitTreeNode,
} from '../../administrative-units.model';
import { ADMINISTRATIVE_UNITS_ROUTES } from '../../administrative-units.routes';
import { ADMINISTRATIVE_UNITS_ROUTES_LOC } from '../../administrative-units.routes.i18n';
import { AdministrativeUnitsService } from '../../services/administrative-units.service';
import {
  ADMINISTRATIVE_UNITS_LIST_RESOLVE_KEY,
  AdministrativeUnitsListResolvedData,
  administrativeUnitsListResolver,
} from './administrative-units-list.resolver';

const UNIT: AdministrativeUnit = {
  code: 'A04003003',
  name: 'Govern de les Illes Balears',
  parentCode: 'A99999999',
  level: 1,
  state: { code: 'V', name: 'Vigent' },
  version: 1,
};
const PAGE = { content: [UNIT], totalElements: 1 } as SpringPage<AdministrativeUnit>;
const SYNC: AdministrativeUnitSync = {
  id: 7,
  type: AdministrativeUnitSyncType.AUTOMATED,
  startedAt: '2026-11-26T03:00:00',
  finishedAt: '2026-11-26T03:00:25',
  result: AdministrativeUnitSyncResult.OK,
  failureReason: null,
  addedCount: 1,
  modifiedCount: 0,
  removedCount: 0,
  executedBy: 'SYSTEM',
};
const TREE: AdministrativeUnitTreeNode[] = [{ ...UNIT, children: [] }];

describe('administrativeUnitsListResolver', () => {
  const getPage = vi.fn();
  const getTree = vi.fn();
  const getLastSync = vi.fn();

  function configure(superUser: boolean): void {
    TestBed.configureTestingModule({
      providers: [
        provideUserPermissions({ superUser }),
        { provide: AdministrativeUnitsService, useValue: { getPage, getTree, getLastSync } },
      ],
    });
  }

  beforeEach(() => {
    getPage.mockReset().mockReturnValue(of(PAGE));
    getTree.mockReset().mockReturnValue(of(TREE));
    getLastSync.mockReset().mockReturnValue(of(SYNC));
  });

  const resolve = () =>
    firstValueFrom(
      TestBed.runInInjectionContext(
        () =>
          administrativeUnitsListResolver(
            {} as ActivatedRouteSnapshot,
            {} as RouterStateSnapshot,
          ) as Observable<AdministrativeUnitsListResolvedData>,
      ),
    );

  it('resolves the first page of valid units, root included, without the last synchronization', async () => {
    configure(false);

    expect(await resolve()).toEqual({ page: PAGE, tree: null, unitsLoadFailed: false, sync: null });
    expect(getLastSync).not.toHaveBeenCalled();
    expect(getTree).not.toHaveBeenCalled();
    expect(getPage).toHaveBeenCalledExactlyOnceWith({
      page: 0,
      size: 10,
      state: AdministrativeUnitStateCode.VALID,
      minLevel: 1,
    });
  });

  it('completes the navigation with an error state when the page cannot be loaded', async () => {
    configure(false);
    getPage.mockReturnValue(throwError(() => new Error('down')));

    expect(await resolve()).toEqual({ page: null, tree: null, unitsLoadFailed: true, sync: null });
  });

  it('resolves the whole tree of valid units for superusers, with the last synchronization', async () => {
    configure(true);
    expect(await resolve()).toEqual({
      page: null,
      tree: TREE,
      unitsLoadFailed: false,
      sync: { last: SYNC, loadFailed: false },
    });
    expect(getTree).toHaveBeenCalledExactlyOnceWith({
      state: AdministrativeUnitStateCode.VALID,
      minLevel: 1,
    });
    expect(getPage).not.toHaveBeenCalled();

    getLastSync.mockReturnValue(of(null));
    expect((await resolve()).sync).toEqual({ last: null, loadFailed: false });
  });

  it('still opens the list when the last synchronization cannot be read', async () => {
    configure(true);
    getLastSync.mockReturnValue(throwError(() => new Error('down')));

    expect(await resolve()).toEqual({
      page: null,
      tree: TREE,
      unitsLoadFailed: false,
      sync: { last: null, loadFailed: true },
    });
  });

  it('completes the navigation with an error state when the tree cannot be loaded', async () => {
    configure(true);
    getTree.mockReturnValue(throwError(() => new Error('down')));

    expect(await resolve()).toMatchObject({ page: null, tree: null, unitsLoadFailed: true });
  });

  it('is registered on the list route, reachable from the application routes', () => {
    expect(ADMINISTRATIVE_UNITS_ROUTES[0].resolve?.[ADMINISTRATIVE_UNITS_LIST_RESOLVE_KEY]).toBe(
      administrativeUnitsListResolver,
    );
    const route = routes.find(({ path }) => path === ADMINISTRATIVE_UNITS_ROUTES_LOC.BASE);
    expect(route?.path).toBe('unitats-organiques');
    expect(route?.data?.['breadcrumb']).toBe('Ut. Orgànica');
  });
});
