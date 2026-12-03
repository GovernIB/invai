import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { provideUserPermissions } from '@core/auth/user-permissions.testing';

import { administrativeUnitsGuard } from './administrative-units.guard';
import {
  ADMINISTRATIVE_UNITS_LIST_ROUTE,
  ADMINISTRATIVE_UNITS_PAGE_ROUTES,
} from './administrative-units.routes';

describe('administrativeUnitsGuard', () => {
  const guard = (superUser: boolean) => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideUserPermissions({ superUser })],
    });
    return TestBed.runInInjectionContext(() =>
      administrativeUnitsGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
  };

  it('lets superusers in', () => {
    expect(guard(true)).toBe(true);
  });

  it('sends anyone else to the maintenances, which open on a tab they can use', () => {
    const redirect = guard(false);

    expect(redirect).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(redirect as UrlTree)).toBe('/manteniments');
  });

  it('guards the list, the synchronization and the detail of a unit', () => {
    for (const route of [ADMINISTRATIVE_UNITS_LIST_ROUTE, ...ADMINISTRATIVE_UNITS_PAGE_ROUTES]) {
      expect(route.canActivate).toEqual([administrativeUnitsGuard]);
    }
  });
});
