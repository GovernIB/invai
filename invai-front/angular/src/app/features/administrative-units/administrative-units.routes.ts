import { inject } from '@angular/core';
import { Route, Router, Routes } from '@angular/router';
import { HELP_TOPICS, helpTopic } from '@core/components/help-modal/help-topics';

import { ADMINISTRATIVE_UNITS_LIST_COMMANDS } from './administrative-units.constants';
import { administrativeUnitsGuard } from './administrative-units.guard';
import {
  ADMINISTRATIVE_UNITS_ROUTES_LABELS,
  ADMINISTRATIVE_UNITS_ROUTES_LOC,
} from './administrative-units.routes.i18n';
import {
  ADMINISTRATIVE_UNIT_DETAIL_RESOLVE_KEY,
  administrativeUnitDetailResolver,
} from './pages/detail/administrative-unit-detail.resolver';
import {
  ADMINISTRATIVE_UNITS_LIST_RESOLVE_KEY,
  administrativeUnitsListResolver,
} from './pages/list/administrative-units-list.resolver';
import {
  ADMINISTRATIVE_UNITS_SYNC_RESOLVE_KEY,
  administrativeUnitsSyncResolver,
} from './pages/sync/administrative-units-sync.resolver';

/**
 * The list of units, a tab of the maintenances shell: /manteniments/unitats-organiques. Like the rest
 * of the units, for INV_SUPER only.
 */
export const ADMINISTRATIVE_UNITS_LIST_ROUTE: Route = {
  path: ADMINISTRATIVE_UNITS_ROUTES_LOC.BASE,
  canActivate: [administrativeUnitsGuard],
  loadComponent: () =>
    import('./pages/list/administrative-units-list').then((m) => m.AdministrativeUnitsList),
  data: {
    breadcrumb: ADMINISTRATIVE_UNITS_ROUTES_LABELS.BASE,
    ...helpTopic(HELP_TOPICS.administrativeUnitsList),
  },
  resolve: {
    [ADMINISTRATIVE_UNITS_LIST_RESOLVE_KEY]: administrativeUnitsListResolver,
  },
};

/**
 * The synchronization and the detail of a unit are pages of their own, outside the maintenance tabs,
 * under /manteniments; the router reaches them once no tab matches the URL. They set their own
 * breadcrumbs.
 */
export const ADMINISTRATIVE_UNITS_PAGE_ROUTES: Routes = [
  // Before ':code', so the path is not read as the code of a unit.
  {
    path: `${ADMINISTRATIVE_UNITS_ROUTES_LOC.BASE}/${ADMINISTRATIVE_UNITS_ROUTES_LOC.SYNC}`,
    canActivate: [administrativeUnitsGuard],
    loadComponent: () =>
      import('./pages/sync/administrative-units-sync').then((m) => m.AdministrativeUnitsSyncPage),
    data: helpTopic(HELP_TOPICS.administrativeUnitsSync),
    resolve: {
      [ADMINISTRATIVE_UNITS_SYNC_RESOLVE_KEY]: administrativeUnitsSyncResolver,
    },
  },
  {
    path: `${ADMINISTRATIVE_UNITS_ROUTES_LOC.BASE}/:code`,
    canActivate: [administrativeUnitsGuard],
    loadComponent: () =>
      import('./pages/detail/administrative-unit-detail').then(
        (m) => m.AdministrativeUnitDetailPage,
      ),
    data: helpTopic(HELP_TOPICS.administrativeUnitDetail),
    resolve: {
      [ADMINISTRATIVE_UNIT_DETAIL_RESOLVE_KEY]: administrativeUnitDetailResolver,
    },
  },
];

/**
 * The units had a menu entry of their own at /unitats-organiques before they moved into the
 * maintenances: the list, the synchronization and a unit go to the same page there, with their
 * query parameters and fragment.
 */
export const ADMINISTRATIVE_UNITS_LEGACY_ROUTES: Routes = [
  {
    path: '**',
    redirectTo: ({ url, queryParams, fragment }) =>
      inject(Router).createUrlTree(
        [...ADMINISTRATIVE_UNITS_LIST_COMMANDS, ...url.map(({ path }) => path)],
        { queryParams, fragment: fragment ?? undefined },
      ),
  },
];
