import { Routes } from '@angular/router';

import { ADMINISTRATIVE_UNITS_ROUTES_LOC } from './administrative-units.routes.i18n';
import { administrativeUnitDetailGuard } from './pages/detail/administrative-unit-detail.guard';
import {
  ADMINISTRATIVE_UNIT_DETAIL_RESOLVE_KEY,
  administrativeUnitDetailResolver,
} from './pages/detail/administrative-unit-detail.resolver';
import {
  ADMINISTRATIVE_UNITS_LIST_RESOLVE_KEY,
  administrativeUnitsListResolver,
} from './pages/list/administrative-units-list.resolver';
import { administrativeUnitsSyncGuard } from './pages/sync/administrative-units-sync.guard';
import {
  ADMINISTRATIVE_UNITS_SYNC_RESOLVE_KEY,
  administrativeUnitsSyncResolver,
} from './pages/sync/administrative-units-sync.resolver';

export const ADMINISTRATIVE_UNITS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/list/administrative-units-list').then((m) => m.AdministrativeUnitsList),
    resolve: {
      [ADMINISTRATIVE_UNITS_LIST_RESOLVE_KEY]: administrativeUnitsListResolver,
    },
  },
  // Before ':code', so the path is not read as the code of a unit.
  {
    path: ADMINISTRATIVE_UNITS_ROUTES_LOC.SYNC,
    canActivate: [administrativeUnitsSyncGuard],
    loadComponent: () =>
      import('./pages/sync/administrative-units-sync').then((m) => m.AdministrativeUnitsSyncPage),
    resolve: {
      [ADMINISTRATIVE_UNITS_SYNC_RESOLVE_KEY]: administrativeUnitsSyncResolver,
    },
  },
  {
    path: ':code',
    canActivate: [administrativeUnitDetailGuard],
    loadComponent: () =>
      import('./pages/detail/administrative-unit-detail').then(
        (m) => m.AdministrativeUnitDetailPage,
      ),
    resolve: {
      [ADMINISTRATIVE_UNIT_DETAIL_RESOLVE_KEY]: administrativeUnitDetailResolver,
    },
  },
];
