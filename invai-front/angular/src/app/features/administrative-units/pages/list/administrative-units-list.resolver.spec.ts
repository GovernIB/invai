import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';

import {
  AdministrativeUnit,
  AdministrativeUnitStateCode,
  AdministrativeUnitSync,
  AdministrativeUnitSyncResult,
  AdministrativeUnitSyncType,
  AdministrativeUnitTreeNode,
} from '../../administrative-units.model';
import { ADMINISTRATIVE_UNITS_LIST_ROUTE } from '../../administrative-units.routes';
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
  const getTree = vi.fn();
  const getLastSync = vi.fn();

  beforeEach(() => {
    getTree.mockReset().mockReturnValue(of(TREE));
    getLastSync.mockReset().mockReturnValue(of(SYNC));
    TestBed.configureTestingModule({
      providers: [{ provide: AdministrativeUnitsService, useValue: { getTree, getLastSync } }],
    });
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

  it('resolves the whole tree of valid units, root included, with the last synchronization', async () => {
    expect(await resolve()).toEqual({
      tree: TREE,
      unitsLoadFailed: false,
      sync: { last: SYNC, loadFailed: false },
    });
    expect(getTree).toHaveBeenCalledExactlyOnceWith({
      state: AdministrativeUnitStateCode.VALID,
      minLevel: 1,
    });

    getLastSync.mockReturnValue(of(null));
    expect((await resolve()).sync).toEqual({ last: null, loadFailed: false });
  });

  it('still opens the list when the last synchronization cannot be read', async () => {
    getLastSync.mockReturnValue(throwError(() => new Error('down')));

    expect(await resolve()).toEqual({
      tree: TREE,
      unitsLoadFailed: false,
      sync: { last: null, loadFailed: true },
    });
  });

  it('completes the navigation with an error state when the tree cannot be loaded', async () => {
    getTree.mockReturnValue(throwError(() => new Error('down')));

    expect(await resolve()).toEqual({
      tree: null,
      unitsLoadFailed: true,
      sync: { last: SYNC, loadFailed: false },
    });
  });

  it('is registered on the list route, the units tab of the maintenances', () => {
    expect(ADMINISTRATIVE_UNITS_LIST_ROUTE.resolve?.[ADMINISTRATIVE_UNITS_LIST_RESOLVE_KEY]).toBe(
      administrativeUnitsListResolver,
    );
    expect(ADMINISTRATIVE_UNITS_LIST_ROUTE.path).toBe('unitats-organiques');
    expect(ADMINISTRATIVE_UNITS_LIST_ROUTE.data?.['breadcrumb']).toBe('Ut. Orgànica');
  });
});
