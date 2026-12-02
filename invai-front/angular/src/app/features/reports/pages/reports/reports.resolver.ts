import { inject } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { ResolveFn } from '@angular/router';
import { OAuthService } from '@core/services/auth.service';
import { SpringPage } from '@models/page.model';
import { PAGINATOR_ROWS } from '@shared/constants/table.constants';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';

import { createReportFiltersForm, toReportCriteria } from '../../forms/report-filters-form.factory';
import { REPORT_APPLICATION_FILTER_GROUP, reportFilterGroupOptionKeys } from '../../reports.filters';
import { ApplicationReportColumn, ApplicationReportRow } from '../../reports.model';
import { reportFilterGroupFor } from '../../reports.permissions';
import { ApplicationReportService } from '../../services/application-report.service';
import {
  ReportFilterOptions,
  ReportFilterOptionsService,
} from '../../services/report-filter-options.service';

export const REPORTS_RESOLVE_KEY = 'reports';

export interface ReportsResolvedData {
  page: SpringPage<ApplicationReportRow> | null;
  columns: ApplicationReportColumn[] | null;
  /**
   * Options of the application filters the user can use; the ones of the tabs load when their
   * panel opens.
   */
  options: ReportFilterOptions;
  pageLoadFailed: boolean;
  optionsLoadFailed: boolean;
}

/** The first page the report shows: default filters (active applications), unsorted. */
export const REPORTS_INITIAL_PAGE = { page: 0, size: PAGINATOR_ROWS } as const;

const failed = <T>(source: Observable<T>) =>
  source.pipe(
    map((value) => ({ value, failed: false })),
    catchError(() => of({ value: null, failed: true })),
  );

/** First page, the columns and the application filter options, so the page renders with its data. */
export const reportsResolver: ResolveFn<ReportsResolvedData> = () => {
  const reportService = inject(ApplicationReportService);
  const optionsService = inject(ReportFilterOptionsService);
  const criteria = toReportCriteria(createReportFiltersForm(inject(FormBuilder)).getRawValue());
  const applicationGroup = reportFilterGroupFor(
    inject(OAuthService).permissions(),
    REPORT_APPLICATION_FILTER_GROUP,
  );

  return forkJoin({
    page: failed(reportService.getPage(criteria, REPORTS_INITIAL_PAGE)),
    columns: failed(reportService.getColumns()),
    options: optionsService.getOptions(reportFilterGroupOptionKeys(applicationGroup)),
  }).pipe(
    map(({ page, columns, options }) => ({
      page: page.value,
      columns: columns.value,
      options: options.options,
      pageLoadFailed: page.failed || columns.failed,
      optionsLoadFailed: options.failed,
    })),
  );
};
