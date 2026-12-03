import { TestBed } from '@angular/core/testing';
import { provideUserPermissions } from '@core/auth/user-permissions.testing';
import { Router, UrlTree } from '@angular/router';
import {
  CATEGORIES_LIST_RESOLVE_KEY,
  categoriesListResolver,
} from '@features/categories/pages/list/categories-list.resolver';
import {
  COMMISSIONS_LIST_RESOLVE_KEY,
  commissionsListResolver,
} from '@features/commissions/pages/list/commissions-list.resolver';
import {
  FIELDS_LIST_RESOLVE_KEY,
  fieldsListResolver,
} from '@features/fields/pages/list/fields-list.resolver';
import {
  ENVIRONMENTS_LIST_RESOLVE_KEY,
  environmentsListResolver,
} from '@features/environments/pages/list/environments-list.resolver';
import {
  SYSTEM_TYPES_LIST_RESOLVE_KEY,
  systemTypesListResolver,
} from '@features/system-types/pages/list/system-types-list.resolver';
import { SYSTEMS_ROUTES_LOC } from '@features/systems/systems.routes.i18n';
import {
  LAYERS_LIST_RESOLVE_KEY,
  layersListResolver,
} from '@features/layers/pages/list/layers-list.resolver';
import {
  LAYER_CATALOG_RESOLVE_KEY,
  layerCatalogResolver,
} from '@features/layers/services/layer-catalog.resolver';
import {
  ROLES_LIST_RESOLVE_KEY,
  rolesListResolver,
} from '@features/roles/pages/list/roles-list.resolver';
import {
  TECHNOLOGIES_LIST_RESOLVE_KEY,
  technologiesListResolver,
} from '@features/technologies/pages/list/technologies-list.resolver';
import {
  SECURITY_MAINTENANCE_RESOLVE_KEY,
  securityMaintenanceResolver,
} from './security/pages/security-maintenance/security-maintenance.resolver';

import {
  DOCUMENT_CATEGORIES_LIST_RESOLVE_KEY,
  documentCategoriesListResolver,
} from '@features/document-categories/pages/list/document-categories-list.resolver';
import {
  DOCUMENT_CATEGORY_DETAIL_RESOLVE_KEY,
  documentCategoryDetailResolver,
} from '@features/document-categories/pages/detail/document-category-detail.resolver';
import { documentCategoryDetailCanDeactivate } from '@features/document-categories/pages/detail/document-category-detail.guard';
import {
  ADMINISTRATIVE_UNITS_LIST_ROUTE,
  ADMINISTRATIVE_UNITS_PAGE_ROUTES,
} from '@features/administrative-units/administrative-units.routes';
import { ADMINISTRATIVE_UNITS_ROUTES_LOC } from '@features/administrative-units/administrative-units.routes.i18n';
import { MAINTENANCES_ROUTES } from './maintenances.routes';
import { MAINTENANCES_ROUTES_LOC } from './maintenances.routes.i18n';

describe('MAINTENANCES_ROUTES', () => {
  const children = MAINTENANCES_ROUTES[0].children!;

  it.each([
    [true, ADMINISTRATIVE_UNITS_ROUTES_LOC.BASE],
    [false, MAINTENANCES_ROUTES_LOC.GENERAL],
  ])(
    'redirects the maintenance root to the first tab a user can open (superuser: %s)',
    (superUser, tab) => {
      TestBed.configureTestingModule({ providers: [provideUserPermissions({ superUser })] });
      const redirectTo = children.find(({ path }) => path === '')?.redirectTo as () => string;

      expect(TestBed.runInInjectionContext(redirectTo)).toBe(tab);
    },
  );

  it('registers the organizational units as the first tab, before general', () => {
    const unitsIndex = children.indexOf(ADMINISTRATIVE_UNITS_LIST_ROUTE);

    expect(children.slice(0, 2).map(({ path }) => path)).toEqual(['', 'unitats-organiques']);
    expect(children[unitsIndex + 1].path).toBe(MAINTENANCES_ROUTES_LOC.GENERAL);
  });

  it('registers the synchronization and the detail of a unit outside the maintenance tabs', () => {
    for (const route of ADMINISTRATIVE_UNITS_PAGE_ROUTES) {
      expect(MAINTENANCES_ROUTES.indexOf(route)).toBeGreaterThan(0);
      expect(children).not.toContain(route);
    }
    expect(ADMINISTRATIVE_UNITS_PAGE_ROUTES.map(({ path }) => path)).toEqual([
      'unitats-organiques/sincronitzacio',
      'unitats-organiques/:code',
    ]);
  });

  it('preloads all general maintenance lists on the grouped route', () => {
    const route = children.find(({ path }) => path === MAINTENANCES_ROUTES_LOC.GENERAL);

    expect(route?.resolve).toEqual({
      [CATEGORIES_LIST_RESOLVE_KEY]: categoriesListResolver,
      [SYSTEM_TYPES_LIST_RESOLVE_KEY]: systemTypesListResolver,
      [FIELDS_LIST_RESOLVE_KEY]: fieldsListResolver,
      [COMMISSIONS_LIST_RESOLVE_KEY]: commissionsListResolver,
    });
  });

  it('preloads the development catalogs and active layer options', () => {
    const route = children.find(({ path }) => path === MAINTENANCES_ROUTES_LOC.DEVELOPMENT);

    expect(route?.resolve).toEqual({
      [ROLES_LIST_RESOLVE_KEY]: rolesListResolver,
      [LAYERS_LIST_RESOLVE_KEY]: layersListResolver,
      [TECHNOLOGIES_LIST_RESOLVE_KEY]: technologiesListResolver,
      [LAYER_CATALOG_RESOLVE_KEY]: layerCatalogResolver,
    });
  });

  it('registers security last and preloads its maintenance resources', () => {
    const securityIndex = children.findIndex(
      ({ path }) => path === MAINTENANCES_ROUTES_LOC.SECURITY,
    );
    const accessibilityIndex = children.findIndex(
      ({ path }) => path === MAINTENANCES_ROUTES_LOC.ACCESSIBILITY,
    );

    expect(securityIndex).toBe(accessibilityIndex + 1);
    expect(children[securityIndex].resolve).toEqual({
      [SECURITY_MAINTENANCE_RESOLVE_KEY]: securityMaintenanceResolver,
    });
  });

  it('registers documentation after integrations and preloads the document categories', () => {
    const integrationsIndex = children.findIndex(
      ({ path }) => path === MAINTENANCES_ROUTES_LOC.INTEGRATIONS,
    );
    const documentationIndex = children.findIndex(
      ({ path }) => path === MAINTENANCES_ROUTES_LOC.DOCUMENTATION,
    );

    expect(documentationIndex).toBe(integrationsIndex + 1);
    expect(children[documentationIndex].resolve).toEqual({
      [DOCUMENT_CATEGORIES_LIST_RESOLVE_KEY]: documentCategoriesListResolver,
    });
  });

  it('registers the detail of a document category outside the maintenance tabs', () => {
    const route = MAINTENANCES_ROUTES.find(
      ({ path }) => path === 'documentacio/categories-documentals/:id',
    );

    expect(MAINTENANCES_ROUTES.indexOf(route!)).toBeGreaterThan(0);
    expect(route?.resolve).toEqual({
      [DOCUMENT_CATEGORY_DETAIL_RESOLVE_KEY]: documentCategoryDetailResolver,
    });
    expect(route?.canDeactivate).toEqual([documentCategoryDetailCanDeactivate]);
  });

  it('registers systems after responsibles and preloads the environments page', () => {
    const responsiblesIndex = children.findIndex(
      ({ path }) => path === MAINTENANCES_ROUTES_LOC.RESPONSIBLES,
    );
    const systemsIndex = children.findIndex(({ path }) => path === SYSTEMS_ROUTES_LOC.BASE);
    const developmentIndex = children.findIndex(
      ({ path }) => path === MAINTENANCES_ROUTES_LOC.DEVELOPMENT,
    );
    const route = children[systemsIndex];

    expect(systemsIndex).toBe(responsiblesIndex + 1);
    expect(developmentIndex).toBe(systemsIndex + 1);
    expect(route.resolve).toEqual({
      [ENVIRONMENTS_LIST_RESOLVE_KEY]: environmentsListResolver,
    });
  });

  it.each([
    [MAINTENANCES_ROUTES_LOC.CATEGORIES, MAINTENANCES_ROUTES_LOC.GENERAL, 'categories'],
    [MAINTENANCES_ROUTES_LOC.SYSTEM_TYPES, MAINTENANCES_ROUTES_LOC.GENERAL, 'system-types'],
    [MAINTENANCES_ROUTES_LOC.FIELDS, MAINTENANCES_ROUTES_LOC.GENERAL, 'fields'],
    [MAINTENANCES_ROUTES_LOC.COMMISSIONS, MAINTENANCES_ROUTES_LOC.GENERAL, 'commissions'],
  ])('redirects %s to its grouped panel', (legacyPath, sectionPath, fragment) => {
    const expectedTree = {} as UrlTree;
    const createUrlTree = vi.fn(() => expectedTree);
    TestBed.configureTestingModule({
      providers: [{ provide: Router, useValue: { createUrlTree } }],
    });
    const route = children.find(({ path }) => path === legacyPath);

    expect(typeof route?.redirectTo).toBe('function');
    const result = TestBed.runInInjectionContext(() =>
      (route!.redirectTo as (data: object) => UrlTree)({}),
    );

    expect(result).toBe(expectedTree);
    expect(createUrlTree).toHaveBeenCalledWith(['/', MAINTENANCES_ROUTES_LOC.BASE, sectionPath], {
      fragment,
    });
  });

  it.each([MAINTENANCES_ROUTES_LOC.SYSTEMS_DATABASES, MAINTENANCES_ROUTES_LOC.ENVIRONMENTS])(
    'redirects the moved %s page to the environments panel in systems',
    (legacyPath) => {
      const expectedTree = {} as UrlTree;
      const createUrlTree = vi.fn(() => expectedTree);
      TestBed.configureTestingModule({
        providers: [{ provide: Router, useValue: { createUrlTree } }],
      });
      const route = children.find(({ path }) => path === legacyPath);

      expect(typeof route?.redirectTo).toBe('function');
      const result = TestBed.runInInjectionContext(() =>
        (route!.redirectTo as (data: { queryParams: Record<string, string> }) => UrlTree)({
          queryParams: { view: 'compact' },
        }),
      );

      expect(result).toBe(expectedTree);
      expect(createUrlTree).toHaveBeenCalledWith(
        ['/', MAINTENANCES_ROUTES_LOC.BASE, SYSTEMS_ROUTES_LOC.BASE],
        { queryParams: { view: 'compact' }, fragment: 'environments' },
      );
    },
  );
});
