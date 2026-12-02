import { HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseApiService } from '@core/services/base-api.service';
import { SpringPage } from '@models/page.model';
import { toPageHttpParams } from '@shared/utils/http-params.utils';
import { cachedRequest } from '@shared/utils/service-cache.utils';
import { Observable, tap } from 'rxjs';

import { SystemType, SystemTypeInput, SystemTypePageParams } from '../system-types.model';

@Injectable({ providedIn: 'root' })
export class SystemTypesService extends BaseApiService {
  protected override readonly ENTITY_URI = 'system-type';

  private readonly _systemTypesCache = new Map<string, Observable<SpringPage<SystemType>>>();

  getAll(params?: SystemTypePageParams): Observable<SpringPage<SystemType>> {
    const requestFactory = () =>
      this.http.get<SpringPage<SystemType>>(this.url(), {
        params: this.toHttpParams(params),
      });

    if (params?.search?.trim()) return requestFactory();

    return cachedRequest(this._systemTypesCache, this.pageCacheKey(params), requestFactory);
  }

  getById(id: number): Observable<SystemType> {
    return this.http.get<SystemType>(this.url(id));
  }

  create(payload: SystemTypeInput): Observable<SystemType> {
    return this.http.post<SystemType>(this.url(), payload).pipe(tap(() => this.clearCache()));
  }

  update(id: number, payload: SystemTypeInput): Observable<SystemType> {
    return this.http.put<SystemType>(this.url(id), payload).pipe(tap(() => this.clearCache()));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(this.url(id)).pipe(tap(() => this.clearCache()));
  }

  reactivate(id: number): Observable<SystemType> {
    return this.http
      .put<SystemType>(this.url('reactivate', id), null)
      .pipe(tap(() => this.clearCache()));
  }

  clearCache(): void {
    this._systemTypesCache.clear();
  }

  private toHttpParams(params?: SystemTypePageParams): HttpParams | undefined {
    if (!params) return undefined;

    let httpParams = toPageHttpParams(params) ?? new HttpParams();
    const criteria: Record<string, string | number | undefined> = {
      name: params.name,
      nameEs: params.nameEs,
      statusId: params.statusId,
      search: params.search?.trim() || undefined,
    };

    Object.entries(criteria).forEach(([key, value]) => {
      if (value !== undefined && value !== '') httpParams = httpParams.set(key, String(value));
    });

    return httpParams.keys().length ? httpParams : undefined;
  }

  private pageCacheKey(params?: SystemTypePageParams): string {
    const sort = Array.isArray(params?.sort) ? params.sort.join('|') : (params?.sort ?? '');

    return JSON.stringify({
      page: params?.page ?? null,
      size: params?.size ?? null,
      sort,
      name: params?.name ?? '',
      nameEs: params?.nameEs ?? '',
      statusId: params?.statusId ?? null,
    });
  }
}
