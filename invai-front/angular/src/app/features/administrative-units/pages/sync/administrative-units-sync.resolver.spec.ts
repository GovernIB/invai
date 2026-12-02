import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { provideUserPermissions } from '@core/auth/user-permissions.testing';
import { SpringPage } from '@models/page.model';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';

import {
  AdministrativeUnitSync,
  AdministrativeUnitSyncDifference,
  AdministrativeUnitSyncDifferenceType,
  AdministrativeUnitSyncResult,
  AdministrativeUnitSyncType,
} from '../../administrative-units.model';
import { ADMINISTRATIVE_UNITS_ROUTES } from '../../administrative-units.routes';
import { AdministrativeUnitsService } from '../../services/administrative-units.service';
import { administrativeUnitsSyncGuard } from './administrative-units-sync.guard';
import {
  ADMINISTRATIVE_UNITS_SYNC_RESOLVE_KEY,
  AdministrativeUnitsSyncResolvedData,
  administrativeUnitsSyncResolver,
} from './administrative-units-sync.resolver';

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
const DIFFERENCES = {
  content: [
    {
      unitCode: 'A04099999',
      unitName: 'Nova unitat',
      type: AdministrativeUnitSyncDifferenceType.ADDED,
      field: null,
      oldValue: null,
      newValue: null,
    },
  ],
  totalElements: 1,
} as SpringPage<AdministrativeUnitSyncDifference>;

describe('administrativeUnitsSyncResolver', () => {
  const getLastSync = vi.fn();
  const getSyncDifferences = vi.fn();

  beforeEach(() => {
    getLastSync.mockReset().mockReturnValue(of(SYNC));
    getSyncDifferences.mockReset().mockReturnValue(of(DIFFERENCES));
    TestBed.configureTestingModule({
      providers: [
        { provide: AdministrativeUnitsService, useValue: { getLastSync, getSyncDifferences } },
      ],
    });
  });

  const resolve = () =>
    firstValueFrom(
      TestBed.runInInjectionContext(
        () =>
          administrativeUnitsSyncResolver(
            {} as ActivatedRouteSnapshot,
            {} as RouterStateSnapshot,
          ) as Observable<AdministrativeUnitsSyncResolvedData>,
      ),
    );

  it('resolves the last run and the first page of its changes, every kind in server order', async () => {
    expect(await resolve()).toEqual({
      last: SYNC,
      lastLoadFailed: false,
      differences: DIFFERENCES,
      differencesLoadFailed: false,
    });
    expect(getSyncDifferences).toHaveBeenCalledExactlyOnceWith(7, { page: 0, size: 10 });
  });

  it.each([
    ['none has run', null],
    ['the last one failed', { ...SYNC, result: AdministrativeUnitSyncResult.KO, addedCount: null }],
    ['the last one is running', { ...SYNC, result: AdministrativeUnitSyncResult.RUNNING }],
    ['the last one changed nothing', { ...SYNC, addedCount: 0 }],
  ])('asks for no changes when %s', async (_, last) => {
    getLastSync.mockReturnValue(of(last));

    expect(await resolve()).toEqual({
      last,
      lastLoadFailed: false,
      differences: null,
      differencesLoadFailed: false,
    });
    expect(getSyncDifferences).not.toHaveBeenCalled();
  });

  it('still opens the page when the last run or its changes fail to load', async () => {
    getSyncDifferences.mockReturnValue(throwError(() => new Error('down')));
    expect(await resolve()).toEqual({
      last: SYNC,
      lastLoadFailed: false,
      differences: null,
      differencesLoadFailed: true,
    });

    getLastSync.mockReturnValue(throwError(() => new Error('down')));
    expect(await resolve()).toEqual({
      last: null,
      lastLoadFailed: true,
      differences: null,
      differencesLoadFailed: false,
    });
  });
});

describe('synchronization route', () => {
  const route = () => ADMINISTRATIVE_UNITS_ROUTES.find(({ path }) => path === 'sincronitzacio');

  it('is registered before the detail, so its path is not read as a unit code', () => {
    const paths = ADMINISTRATIVE_UNITS_ROUTES.map(({ path }) => path);

    expect(paths.indexOf('sincronitzacio')).toBeGreaterThan(-1);
    expect(paths.indexOf('sincronitzacio')).toBeLessThan(paths.indexOf(':code'));
    expect(route()?.resolve?.[ADMINISTRATIVE_UNITS_SYNC_RESOLVE_KEY]).toBe(
      administrativeUnitsSyncResolver,
    );
    expect(route()?.canActivate).toEqual([administrativeUnitsSyncGuard]);
  });

  it.each([
    [true, true],
    [false, '/unitats-organiques'],
  ])('lets superusers in (%s) and sends the others back to the list', (superUser, expected) => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideUserPermissions({ superUser })],
    });

    const result = TestBed.runInInjectionContext(() =>
      administrativeUnitsSyncGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

    expect(result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : result).toBe(
      expected,
    );
  });
});
