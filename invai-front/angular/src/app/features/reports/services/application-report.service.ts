import { HttpResponse } from '@angular/common/http';
import { Injectable, LOCALE_ID, inject } from '@angular/core';
import { BaseApiService } from '@core/services/base-api.service';
import { contentDispositionFileName } from '@features/applications/services/application-documentation.service';
import { PageParams, SpringPage } from '@models/page.model';
import { toPageHttpParams } from '@shared/utils/http-params.utils';
import { cachedRequest } from '@shared/utils/service-cache.utils';
import { map, Observable } from 'rxjs';

import {
  ApplicationReportColumn,
  ApplicationReportCriteria,
  ApplicationReportFile,
  ApplicationReportRow,
} from '../reports.model';
import { compactReportCriteria, reportCriteriaHttpParams } from '../reports.utils';

/** Name of the export when the response does not suggest one. */
export const APPLICATION_REPORT_FALLBACK_FILE_NAME = 'informe-aplicacions.csv';

/**
 * Applications report of the back-end (`report/application`, for every role, each one with only
 * the sections it can read in the tabs): a page of rows, the columns of the CSV and the CSV itself.
 * The pages are search results and are not cached; the columns only change with the language, so
 * they are.
 */
@Injectable({ providedIn: 'root' })
export class ApplicationReportService extends BaseApiService {
  protected readonly ENTITY_URI = 'report/application';

  private readonly locale = inject(LOCALE_ID);
  private readonly columnsCache = new Map<string, Observable<ApplicationReportColumn[]>>();

  getPage(
    criteria: ApplicationReportCriteria,
    page: PageParams,
  ): Observable<SpringPage<ApplicationReportRow>> {
    const params = reportCriteriaHttpParams(criteria, toPageHttpParams(page));
    return this.http.get<SpringPage<ApplicationReportRow>>(this.url('all'), { params });
  }

  getColumns(): Observable<ApplicationReportColumn[]> {
    return cachedRequest(this.columnsCache, this.locale, () =>
      this.http.get<ApplicationReportColumn[]>(this.url('columns')),
    );
  }

  /**
   * The whole report as CSV. The filters and the columns go in the body (so a long list of
   * identifiers does not have to fit in the URL); the sort goes as a query parameter.
   */
  export(
    criteria: ApplicationReportCriteria,
    columns: string[],
    sort?: string | string[],
  ): Observable<ApplicationReportFile> {
    const body = { filters: compactReportCriteria(criteria), columns };
    return this.http
      .post(this.url('export'), body, {
        params: toPageHttpParams({ sort }),
        observe: 'response',
        responseType: 'blob',
      })
      .pipe(
        map((response: HttpResponse<Blob>) => ({
          blob: response.body ?? new Blob(),
          fileName:
            contentDispositionFileName(response.headers.get('Content-Disposition')) ??
            APPLICATION_REPORT_FALLBACK_FILE_NAME,
        })),
      );
  }
}
