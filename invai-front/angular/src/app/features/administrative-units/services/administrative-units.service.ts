import { HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseApiService } from '@core/services/base-api.service';
import { SpringPage } from '@models/page.model';
import { toPageHttpParams } from '@shared/utils/http-params.utils';
import { cachedRequest, pageParamsCacheKey } from '@shared/utils/service-cache.utils';
import { map, Observable, tap } from 'rxjs';
import {
  AdministrativeUnit,
  AdministrativeUnitDetail,
  AdministrativeUnitFilterParams,
  AdministrativeUnitPageParams,
  AdministrativeUnitSync,
  AdministrativeUnitSyncDifference,
  AdministrativeUnitSyncDifferencePageParams,
  AdministrativeUnitTreeNode,
  AdministrativeUnitTreeResponse,
} from '../administrative-units.model';

@Injectable({ providedIn: 'root' })
export class AdministrativeUnitsService extends BaseApiService {
  protected override readonly ENTITY_URI = 'adm-unit';
  private readonly pages = new Map<string, Observable<SpringPage<AdministrativeUnit>>>();
  private readonly trees = new Map<string, Observable<AdministrativeUnitTreeNode[]>>();

  /** Free-text searches always reach the server; the other pages are shared until {@link clearCache}. */
  getPage(params?: AdministrativeUnitPageParams): Observable<SpringPage<AdministrativeUnit>> {
    const httpParams = withFilterParams(toPageHttpParams(params) ?? new HttpParams(), params);
    const request = () =>
      this.http.get<SpringPage<AdministrativeUnit>>(this.url(), { params: httpParams });
    return params?.search?.trim()
      ? request()
      : cachedRequest(
          this.pages,
          `${pageParamsCacheKey(params)};${filterCacheKey(params)}`,
          request,
        );
  }

  /**
   * The whole tree of units, not paged: the top units with every unit below them that the tree
   * includes, by name at every level. A unit that meets the filters comes with the units above it
   * (down to `minLevel`); the units below it, only if they meet them too. INV_SUPER only (HTTP 403
   * otherwise). Like the pages, free-text searches always reach the server and the rest are shared
   * until {@link clearCache}.
   */
  getTree(params?: AdministrativeUnitFilterParams): Observable<AdministrativeUnitTreeNode[]> {
    const httpParams = withFilterParams(new HttpParams(), params);
    const request = () =>
      this.http
        .get<AdministrativeUnitTreeResponse>(this.url('tree'), { params: httpParams })
        .pipe(map((response) => response?.admUnit ?? []));
    return params?.search?.trim()
      ? request()
      : cachedRequest(this.trees, filterCacheKey(params), request);
  }

  /** The unit with its superior units and valid children. INV_SUPER only (HTTP 403 otherwise). */
  getByCode(code: string): Observable<AdministrativeUnitDetail> {
    return this.http.get<AdministrativeUnitDetail>(this.url(encodeURIComponent(code)));
  }

  /**
   * Synchronizes the units with DIR3CAIB and answers when it has finished, which may take a while.
   * INV_SUPER only. A run already in progress, or one that fails, answers a structured 400 and leaves
   * the units as they were; otherwise the units changed, so the cached pages are dropped.
   */
  synchronize(): Observable<AdministrativeUnitSync> {
    return this.http
      .post<AdministrativeUnitSync>(this.url('sync'), null)
      .pipe(tap(() => this.clearCache()));
  }

  /** The last synchronization launched, whatever its result, or `null` (HTTP 204) if there is none. */
  getLastSync(): Observable<AdministrativeUnitSync | null> {
    return this.http
      .get<AdministrativeUnitSync | null>(this.url('sync', 'last'))
      .pipe(map((sync) => sync ?? null));
  }

  /** A page of what a synchronization changed. A KO or running one has nothing registered. */
  getSyncDifferences(
    syncId: number,
    params?: AdministrativeUnitSyncDifferencePageParams,
  ): Observable<SpringPage<AdministrativeUnitSyncDifference>> {
    let httpParams = toPageHttpParams(params) ?? new HttpParams();
    if (params?.type) httpParams = httpParams.set('type', params.type);
    return this.http.get<SpringPage<AdministrativeUnitSyncDifference>>(
      this.url('sync', syncId, 'differences'),
      { params: httpParams },
    );
  }

  clearCache(): void {
    this.pages.clear();
    this.trees.clear();
  }
}

/** Adds the filters that are set; blank texts are left out. */
function withFilterParams(
  httpParams: HttpParams,
  params: AdministrativeUnitFilterParams | undefined,
): HttpParams {
  const search = params?.search?.trim();
  const parentCode = params?.parentCode?.trim();
  let result = httpParams;
  if (search) result = result.set('search', search);
  if (params?.state) result = result.set('state', params.state);
  if (parentCode) result = result.set('parentCode', parentCode);
  if (params?.minLevel != null) result = result.set('minLevel', String(params.minLevel));
  return result;
}

/** The filters a cached request differs by (searches are never cached). */
function filterCacheKey(params: AdministrativeUnitFilterParams | undefined): string {
  return [
    `state=${params?.state ?? ''}`,
    `parentCode=${params?.parentCode?.trim() ?? ''}`,
    `minLevel=${params?.minLevel ?? ''}`,
  ].join(';');
}
