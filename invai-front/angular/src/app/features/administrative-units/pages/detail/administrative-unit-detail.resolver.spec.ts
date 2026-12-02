import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { provideRouter } from '@angular/router';
import { provideUserPermissions } from '@core/auth/user-permissions.testing';
import { ApplicationStatus } from '@features/applications/applications.model';
import { ApplicationInfrastructureFilterOptionsService } from '@features/applications/services/application-infrastructure-filter-options.service';
import { ApplicationOptionsService } from '@features/applications/services/application-options.service';
import { ApplicationsService } from '@features/applications/services/applications.service';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';

import { AdministrativeUnitDetail } from '../../administrative-units.model';
import { ADMINISTRATIVE_UNITS_ROUTES } from '../../administrative-units.routes';
import { AdministrativeUnitsService } from '../../services/administrative-units.service';
import { administrativeUnitDetailGuard } from './administrative-unit-detail.guard';
import {
  ADMINISTRATIVE_UNIT_DETAIL_RESOLVE_KEY,
  AdministrativeUnitDetailResolvedData,
  administrativeUnitDetailResolver,
} from './administrative-unit-detail.resolver';

const UNIT: AdministrativeUnitDetail = {
  code: 'A04019281',
  name: 'Fundació Bit',
  parentCode: 'A04003003',
  level: 3,
  ancestors: [],
  children: [],
};
const OPTIONS = { categories: [], informationSystems: [], scopes: [], commissions: [] };
const APPLICATIONS = { content: [], totalElements: 0 };

describe('administrative unit detail route', () => {
  const getByCode = vi.fn();
  const getAdministrativeUnitPage = vi.fn();

  function configure(superUser = true): void {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideUserPermissions({ superUser }),
        { provide: AdministrativeUnitsService, useValue: { getByCode } },
        { provide: ApplicationsService, useValue: { getAdministrativeUnitPage } },
        { provide: ApplicationOptionsService, useValue: { getStaticOptions: () => of(OPTIONS) } },
        {
          provide: ApplicationInfrastructureFilterOptionsService,
          useValue: {
            getPhysicalServerOptions: () => of([{ label: 'app01', value: 1 }]),
            getDatabaseOptions: () => throwError(() => new Error('down')),
            getEnvironmentOptions: () => of([]),
          },
        },
      ],
    });
  }

  const resolve = (code = 'A04019281') =>
    firstValueFrom(
      TestBed.runInInjectionContext(
        () =>
          administrativeUnitDetailResolver(
            { paramMap: convertToParamMap({ code }) } as ActivatedRouteSnapshot,
            {} as RouterStateSnapshot,
          ) as Observable<AdministrativeUnitDetailResolvedData>,
      ),
    );

  beforeEach(() => {
    getByCode.mockReset().mockReturnValue(of(UNIT));
    getAdministrativeUnitPage.mockReset().mockReturnValue(of(APPLICATIONS));
  });

  it('resolves the unit, its first page of active applications and the filter options', async () => {
    configure();

    expect(await resolve()).toEqual({
      code: 'A04019281',
      unit: UNIT,
      applications: APPLICATIONS,
      applicationsLoadFailed: false,
      options: OPTIONS,
      infrastructureOptions: {
        servers: [{ label: 'app01', value: 1 }],
        databases: [],
        environments: [],
      },
    });
    expect(getByCode).toHaveBeenCalledExactlyOnceWith('A04019281');
    expect(getAdministrativeUnitPage).toHaveBeenCalledExactlyOnceWith('A04019281', {
      page: 0,
      size: 10,
      statusId: ApplicationStatus.ACTIVE,
    });
  });

  it('completes the navigation when the unit or its applications cannot be read', async () => {
    configure();
    getByCode.mockReturnValue(throwError(() => new Error('400')));
    getAdministrativeUnitPage.mockReturnValue(throwError(() => new Error('down')));

    expect(await resolve('NOT-A-UNIT')).toMatchObject({
      code: 'NOT-A-UNIT',
      unit: null,
      applications: null,
      applicationsLoadFailed: true,
    });
  });

  it('opens the detail to superusers only and sends anyone else back to the list', () => {
    const guard = () =>
      TestBed.runInInjectionContext(() =>
        administrativeUnitDetailGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
      );

    configure(true);
    expect(guard()).toBe(true);

    TestBed.resetTestingModule();
    configure(false);
    const redirect = guard();
    expect(redirect).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(redirect as UrlTree)).toBe('/unitats-organiques');
  });

  it('is registered with its guard and resolver on the unit code', () => {
    const route = ADMINISTRATIVE_UNITS_ROUTES.find(({ path }) => path === ':code');

    expect(route?.canActivate).toEqual([administrativeUnitDetailGuard]);
    expect(route?.resolve?.[ADMINISTRATIVE_UNIT_DETAIL_RESOLVE_KEY]).toBe(
      administrativeUnitDetailResolver,
    );
  });
});
