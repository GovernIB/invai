import { ToastMessageOptions } from 'primeng/api';

import {
  AdministrativeUnitSync,
  AdministrativeUnitSyncResult,
} from '../../administrative-units.model';
import {
  ADMINISTRATIVE_UNITS_SYNC_SUCCESS_DETAIL,
  ADMINISTRATIVE_UNITS_SYNC_TEXTS,
} from './administrative-units-sync.i18n';

/**
 * The toast for a run launched by hand, wherever it was launched from: its counts when it ended OK,
 * nothing otherwise (a refused or failed run answers a structured 400 that the server error dialog
 * shows, and the run itself is registered with its reason).
 */
export function administrativeUnitsSyncResultMessage(
  sync: AdministrativeUnitSync,
): ToastMessageOptions | null {
  return sync.result === AdministrativeUnitSyncResult.OK
    ? {
        severity: 'success',
        summary: ADMINISTRATIVE_UNITS_SYNC_TEXTS.successSummary,
        detail: ADMINISTRATIVE_UNITS_SYNC_SUCCESS_DETAIL(
          sync.addedCount ?? 0,
          sync.modifiedCount ?? 0,
          sync.removedCount ?? 0,
        ),
      }
    : null;
}

/** The toast for a run whose request failed without a message of the back-end's own. */
export const ADMINISTRATIVE_UNITS_SYNC_ERROR_MESSAGE: ToastMessageOptions = {
  severity: 'error',
  summary: ADMINISTRATIVE_UNITS_SYNC_TEXTS.errorSummary,
  detail: ADMINISTRATIVE_UNITS_SYNC_TEXTS.syncError,
};
