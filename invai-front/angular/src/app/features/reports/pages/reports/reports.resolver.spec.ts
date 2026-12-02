import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { provideUserPermissions } from '@core/auth/user-permissions.testing';
import { ApplicationStatus } from '@features/applications/applications.model';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';

import { REPORTS_ROUTES } from '../../reports.routes';
import { ApplicationReportService } from '../../services/application-report.service';
import { ReportFilterOptionsService } from '../../services/report-filter-options.service';
import { REPORTS_RESOLVE_KEY, ReportsResolvedData, reportsResolver } from './reports.resolver';

const PAGE = { content: [], totalElements: 0 };
const COLUMNS = [{ key: 'code', name: 'Codi' }];

describe('reportsResolver', () => {
  let getPage: ReturnType<typeof vi.fn>;
  let getColumns: ReturnType<typeof vi.fn>;
  let getOptions: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getPage = vi.fn(() => of(PAGE));
    getColumns = vi.fn(() => of(COLUMNS));
    getOptions = vi.fn(() => of({ options: { categoryIds: [{ value: 1, label: 'Gestió' }] }, failed: false }));
    TestBed.configureTestingModule({
      providers: [
        provideUserPermissions(),
        { provide: ApplicationReportService, useValue: { getPage, getColumns } },
        { provide: ReportFilterOptionsService, useValue: { getOptions } },
      ],
    });
  });

  const resolve = () =>
    TestBed.runInInjectionContext(() =>
      firstValueFrom(
        reportsResolver(
          {} as ActivatedRouteSnapshot,
          {} as RouterStateSnapshot,
        ) as Observable<ReportsResolvedData>,
      ),
    );

  it('is registered on the reports page', () => {
    expect(REPORTS_ROUTES[0].resolve?.[REPORTS_RESOLVE_KEY]).toBe(reportsResolver);
  });

  it('reads the first page of active applications, the columns and the application options', async () => {
    await expect(resolve()).resolves.toEqual({
      page: PAGE,
      columns: COLUMNS,
      options: { categoryIds: [{ value: 1, label: 'Gestió' }] },
      pageLoadFailed: false,
      optionsLoadFailed: false,
    });

    expect(getPage).toHaveBeenCalledWith(
      expect.objectContaining({ statusIds: [ApplicationStatus.ACTIVE], categoryIds: [] }),
      { page: 0, size: 10 },
    );
    expect(getOptions).toHaveBeenCalledWith([
      'categoryIds',
      'systemTypeIds',
      'fieldIds',
      'commissionIds',
      'serverIds',
      'databaseIds',
      'environmentIds',
    ]);
  });

  it('reads no infrastructure catalog for a user who cannot read the systems', async () => {
    TestBed.configureTestingModule({ providers: [provideUserPermissions({ systems: false })] });

    await resolve();

    expect(getOptions).toHaveBeenCalledWith([
      'categoryIds',
      'systemTypeIds',
      'fieldIds',
      'commissionIds',
    ]);
  });

  it('completes with a degraded result when the page or the columns fail', async () => {
    getPage.mockReturnValue(throwError(() => new Error('page')));
    getColumns.mockReturnValue(throwError(() => new Error('columns')));
    getOptions.mockReturnValue(of({ options: {}, failed: true }));

    await expect(resolve()).resolves.toEqual({
      page: null,
      columns: null,
      options: {},
      pageLoadFailed: true,
      optionsLoadFailed: true,
    });
  });
});
