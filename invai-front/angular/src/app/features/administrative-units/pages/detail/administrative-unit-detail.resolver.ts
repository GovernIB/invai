import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import {
  Application,
  ApplicationInfrastructureFilterOptions,
  ApplicationPageParams,
  ApplicationStatus,
} from '@features/applications/applications.model';
import { resolveApplicationOptions } from '@features/applications/resolvers/application-options.resolver';
import { ApplicationInfrastructureFilterOptionsService } from '@features/applications/services/application-infrastructure-filter-options.service';
import {
  ApplicationOptionsService,
  ApplicationSelectOptions,
} from '@features/applications/services/application-options.service';
import { ApplicationsService } from '@features/applications/services/applications.service';
import { SpringPage } from '@models/page.model';
import { PAGINATOR_ROWS } from '@shared/constants/table.constants';
import { catchError, forkJoin, map, of } from 'rxjs';

import { AdministrativeUnitDetail } from '../../administrative-units.model';
import { AdministrativeUnitsService } from '../../services/administrative-units.service';

export const ADMINISTRATIVE_UNIT_DETAIL_RESOLVE_KEY = 'administrativeUnitDetail';

export interface AdministrativeUnitDetailResolvedData {
  code: string;
  /** null when the unit could not be read (unknown code or a failed request). */
  unit: AdministrativeUnitDetail | null;
  applications: SpringPage<Application> | null;
  applicationsLoadFailed: boolean;
  options: ApplicationSelectOptions;
  infrastructureOptions: ApplicationInfrastructureFilterOptions;
}

/** The same first page the applications section asks for with its default filters: the active ones. */
export const ADMINISTRATIVE_UNIT_APPLICATIONS_INITIAL_PARAMS: ApplicationPageParams = {
  page: 0,
  size: PAGINATOR_ROWS,
  statusId: ApplicationStatus.ACTIVE,
};

export const administrativeUnitDetailResolver: ResolveFn<AdministrativeUnitDetailResolvedData> = (
  route,
) => {
  const code = route.paramMap.get('code') ?? '';
  const infrastructure = inject(ApplicationInfrastructureFilterOptionsService);

  return forkJoin({
    unit: inject(AdministrativeUnitsService)
      .getByCode(code)
      .pipe(catchError(() => of(null))),
    applications: inject(ApplicationsService)
      .getAdministrativeUnitPage(code, ADMINISTRATIVE_UNIT_APPLICATIONS_INITIAL_PARAMS)
      .pipe(
        map((page) => ({ page, failed: false })),
        catchError(() => of({ page: null, failed: true })),
      ),
    options: resolveApplicationOptions(inject(ApplicationOptionsService)),
    servers: infrastructure.getPhysicalServerOptions().pipe(catchError(() => of([]))),
    databases: infrastructure.getDatabaseOptions().pipe(catchError(() => of([]))),
    environments: infrastructure.getEnvironmentOptions().pipe(catchError(() => of([]))),
  }).pipe(
    map(({ unit, applications, options, servers, databases, environments }) => ({
      code,
      unit,
      applications: applications.page,
      applicationsLoadFailed: applications.failed,
      options: options.options,
      infrastructureOptions: { servers, databases, environments },
    })),
  );
};
