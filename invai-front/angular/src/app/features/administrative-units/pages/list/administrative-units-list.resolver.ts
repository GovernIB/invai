import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { OAuthService } from '@core/services/auth.service';
import { SpringPage } from '@models/page.model';
import { PAGINATOR_ROWS } from '@shared/constants/table.constants';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';

import {
  ADMINISTRATIVE_UNITS_DEFAULT_STATE,
  ADMINISTRATIVE_UNITS_LIST_MIN_LEVEL,
} from '../../administrative-units.constants';
import {
  AdministrativeUnit,
  AdministrativeUnitFilterParams,
  AdministrativeUnitPageParams,
  AdministrativeUnitSync,
  AdministrativeUnitTreeNode,
} from '../../administrative-units.model';
import { AdministrativeUnitsService } from '../../services/administrative-units.service';

export const ADMINISTRATIVE_UNITS_LIST_RESOLVE_KEY = 'administrativeUnitsList';

export interface AdministrativeUnitsListResolvedData {
  /** The first page of units, for the roles without INV_SUPER; `null` for INV_SUPER or if it failed. */
  page: SpringPage<AdministrativeUnit> | null;
  /** The whole tree of units, for INV_SUPER only (the back-end's rule); `null` otherwise or if it failed. */
  tree: AdministrativeUnitTreeNode[] | null;
  unitsLoadFailed: boolean;
  /** The last synchronization with DIR3CAIB; `null` for users without INV_SUPER, who can't read it. */
  sync: { last: AdministrativeUnitSync | null; loadFailed: boolean } | null;
}

/** The filters the list opens with: the valid units, root included. */
export const ADMINISTRATIVE_UNITS_LIST_INITIAL_FILTERS: AdministrativeUnitFilterParams = {
  state: ADMINISTRATIVE_UNITS_DEFAULT_STATE,
  minLevel: ADMINISTRATIVE_UNITS_LIST_MIN_LEVEL,
};

/** The same page the list asks for with its default filters, sorted by the server. */
export const ADMINISTRATIVE_UNITS_LIST_INITIAL_PARAMS: AdministrativeUnitPageParams = {
  page: 0,
  size: PAGINATOR_ROWS,
  ...ADMINISTRATIVE_UNITS_LIST_INITIAL_FILTERS,
};

type ResolvedUnits = Pick<AdministrativeUnitsListResolvedData, 'page' | 'tree' | 'unitsLoadFailed'>;

export const administrativeUnitsListResolver: ResolveFn<
  AdministrativeUnitsListResolvedData
> = () => {
  const service = inject(AdministrativeUnitsService);
  // GET adm-unit/tree and GET adm-unit/sync/last are INV_SUPER only (AdmUnitController,
  // PRE_AUTH_SUPER); GET adm-unit, for every role.
  const superUser = inject(OAuthService).permissions().superUser;

  const units: Observable<ResolvedUnits> = superUser
    ? service.getTree(ADMINISTRATIVE_UNITS_LIST_INITIAL_FILTERS).pipe(
        map((tree) => ({ page: null, tree, unitsLoadFailed: false })),
        catchError(() => of({ page: null, tree: null, unitsLoadFailed: true })),
      )
    : service.getPage(ADMINISTRATIVE_UNITS_LIST_INITIAL_PARAMS).pipe(
        map((page) => ({ page, tree: null, unitsLoadFailed: false })),
        catchError(() => of({ page: null, tree: null, unitsLoadFailed: true })),
      );

  return forkJoin({
    units,
    sync: superUser
      ? service.getLastSync().pipe(
          map((last) => ({ last, loadFailed: false })),
          catchError(() => of({ last: null, loadFailed: true })),
        )
      : of(null),
  }).pipe(map(({ units, sync }) => ({ ...units, sync })));
};
