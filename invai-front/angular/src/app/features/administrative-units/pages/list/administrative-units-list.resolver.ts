import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';

import {
  ADMINISTRATIVE_UNITS_DEFAULT_STATE,
  ADMINISTRATIVE_UNITS_LIST_MIN_LEVEL,
} from '../../administrative-units.constants';
import {
  AdministrativeUnitFilterParams,
  AdministrativeUnitSync,
  AdministrativeUnitTreeNode,
} from '../../administrative-units.model';
import { AdministrativeUnitsService } from '../../services/administrative-units.service';

export const ADMINISTRATIVE_UNITS_LIST_RESOLVE_KEY = 'administrativeUnitsList';

export interface AdministrativeUnitsListResolvedData {
  /** The whole tree of units; `null` if it failed. */
  tree: AdministrativeUnitTreeNode[] | null;
  unitsLoadFailed: boolean;
  /** The last synchronization with DIR3CAIB. */
  sync: { last: AdministrativeUnitSync | null; loadFailed: boolean };
}

/** The filters the list opens with: the valid units, root included. */
export const ADMINISTRATIVE_UNITS_LIST_INITIAL_FILTERS: AdministrativeUnitFilterParams = {
  state: ADMINISTRATIVE_UNITS_DEFAULT_STATE,
  minLevel: ADMINISTRATIVE_UNITS_LIST_MIN_LEVEL,
};

/**
 * The whole tree of units and the last synchronization. Both are INV_SUPER only in the back-end
 * (AdmUnitController, PRE_AUTH_SUPER), as the units are in the front-end (administrativeUnitsGuard).
 */
export const administrativeUnitsListResolver: ResolveFn<
  AdministrativeUnitsListResolvedData
> = () => {
  const service = inject(AdministrativeUnitsService);

  return forkJoin({
    units: service.getTree(ADMINISTRATIVE_UNITS_LIST_INITIAL_FILTERS).pipe(
      map((tree) => ({ tree, unitsLoadFailed: false })),
      catchError(() => of({ tree: null, unitsLoadFailed: true })),
    ),
    sync: service.getLastSync().pipe(
      map((last) => ({ last, loadFailed: false })),
      catchError(() => of({ last: null, loadFailed: true })),
    ),
  }).pipe(map(({ units, sync }) => ({ ...units, sync })));
};
