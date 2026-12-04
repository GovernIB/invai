import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { SpringPage } from '@models/page.model';
import { PAGINATOR_ROWS } from '@shared/constants/table.constants';
import { catchError, map, Observable, of, switchMap } from 'rxjs';

import {
  AdministrativeUnitSync,
  AdministrativeUnitSyncDifference,
  AdministrativeUnitSyncDifferencePageParams,
  AdministrativeUnitSyncResult,
} from '../../administrative-units.model';
import { AdministrativeUnitsService } from '../../services/administrative-units.service';

export const ADMINISTRATIVE_UNITS_SYNC_RESOLVE_KEY = 'administrativeUnitsSync';

/** The last synchronization and the first page of what it changed, each with its own failure. */
export interface AdministrativeUnitsSyncResolvedData {
  last: AdministrativeUnitSync | null;
  lastLoadFailed: boolean;
  differences: SpringPage<AdministrativeUnitSyncDifference> | null;
  differencesLoadFailed: boolean;
}

/** The changes come with every kind and the back-end's default order (as they were found). */
export const ADMINISTRATIVE_UNITS_SYNC_DIFFERENCES_INITIAL_PARAMS: AdministrativeUnitSyncDifferencePageParams =
  { page: 0, size: PAGINATOR_ROWS };

/**
 * Only a run that ended OK applied changes: a KO one rolls them back and a running one has none yet.
 * An OK run whose counts are all zero found nothing to change.
 */
export function syncHasChanges(
  sync: AdministrativeUnitSync | null,
): sync is AdministrativeUnitSync {
  return (
    sync?.result === AdministrativeUnitSyncResult.OK &&
    (sync.addedCount ?? 0) + (sync.modifiedCount ?? 0) + (sync.removedCount ?? 0) > 0
  );
}

/** Never fails: a failed request is reported in the data, so the page still opens. */
export function loadAdministrativeUnitsSync(
  service: AdministrativeUnitsService,
): Observable<AdministrativeUnitsSyncResolvedData> {
  return service.getLastSync().pipe(
    switchMap((last) => {
      if (!syncHasChanges(last)) {
        return of({ last, lastLoadFailed: false, differences: null, differencesLoadFailed: false });
      }
      return service
        .getSyncDifferences(last.id, ADMINISTRATIVE_UNITS_SYNC_DIFFERENCES_INITIAL_PARAMS)
        .pipe(
          map((differences) => ({
            last,
            lastLoadFailed: false,
            differences,
            differencesLoadFailed: false,
          })),
          catchError(() =>
            of({ last, lastLoadFailed: false, differences: null, differencesLoadFailed: true }),
          ),
        );
    }),
    catchError(() =>
      of({ last: null, lastLoadFailed: true, differences: null, differencesLoadFailed: false }),
    ),
  );
}

/** Never fails, so the page opens even when the last run or its changes could not be read. */
export const administrativeUnitsSyncResolver: ResolveFn<AdministrativeUnitsSyncResolvedData> = () =>
  loadAdministrativeUnitsSync(inject(AdministrativeUnitsService));
