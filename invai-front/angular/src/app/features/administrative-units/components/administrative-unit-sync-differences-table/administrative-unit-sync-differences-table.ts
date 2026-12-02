import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  ViewEncapsulation,
} from '@angular/core';
import { TableComponentBase } from '@shared/classes/table-component-base';
import { Skeleton } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';

import {
  ADMINISTRATIVE_UNIT_SYNC_DIFFERENCE_FIELD_LABELS,
  ADMINISTRATIVE_UNIT_SYNC_DIFFERENCE_TYPE_OPTIONS,
} from '../../administrative-units-sync.constants';
import { ADMINISTRATIVE_UNIT_STATE_OPTIONS } from '../../administrative-units.constants';
import {
  AdministrativeUnitSyncDifference,
  AdministrativeUnitSyncDifferenceField,
  AdministrativeUnitSyncDifferenceType,
} from '../../administrative-units.model';
import { ADMINISTRATIVE_UNIT_SYNC_DIFFERENCES_NO_VALUE } from './administrative-unit-sync-differences-table.i18n';

/** A difference as its row shows it: every value already in the user's words. */
export interface AdministrativeUnitSyncDifferenceRow {
  unitCode: string;
  unitName: string;
  type: string;
  /** Empty for a unit added or removed: field and values only apply to a modification. */
  field: string;
  oldValue: string;
  newValue: string;
}

const TYPE_LABELS = new Map(
  ADMINISTRATIVE_UNIT_SYNC_DIFFERENCE_TYPE_OPTIONS.map(({ value, label }) => [value, label]),
);
const STATE_LABELS = new Map<string, string>(
  ADMINISTRATIVE_UNIT_STATE_OPTIONS.map(({ value, label }) => [value, label]),
);

export function toAdministrativeUnitSyncDifferenceRow(
  difference: AdministrativeUnitSyncDifference,
): AdministrativeUnitSyncDifferenceRow {
  const modified = difference.type === AdministrativeUnitSyncDifferenceType.MODIFIED;
  const value = (raw: string | null): string => {
    if (!modified) return '';
    if (raw == null || raw === '') return ADMINISTRATIVE_UNIT_SYNC_DIFFERENCES_NO_VALUE;
    // The back-end keeps a state as its DIR3CAIB code; an unknown one is shown as it comes.
    return difference.field === AdministrativeUnitSyncDifferenceField.STATE
      ? (STATE_LABELS.get(raw) ?? raw)
      : raw;
  };
  return {
    unitCode: difference.unitCode,
    unitName: difference.unitName,
    type: TYPE_LABELS.get(difference.type) ?? difference.type,
    field:
      modified && difference.field
        ? (ADMINISTRATIVE_UNIT_SYNC_DIFFERENCE_FIELD_LABELS[difference.field] ?? difference.field)
        : '',
    oldValue: value(difference.oldValue),
    newValue: value(difference.newValue),
  };
}

/**
 * What a synchronization with DIR3CAIB changed: units added and removed, and each modified field of
 * a unit with its value before and after. A read-only display: no row activation, hover or actions
 * (a removed unit has no detail to open).
 */
@Component({
  selector: 'app-administrative-unit-sync-differences-table',
  standalone: true,
  imports: [Skeleton, TableModule],
  templateUrl: './administrative-unit-sync-differences-table.html',
  styleUrls: ['../../../../shared/styles/development-maintenance-table.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdministrativeUnitSyncDifferencesTable extends TableComponentBase<AdministrativeUnitSyncDifference> {
  first = input(0);
  isInitialLoading = input(false);

  protected readonly rows = computed(() => this.value().map(toAdministrativeUnitSyncDifferenceRow));
  protected readonly skeletonRows = Array.from({ length: this.PAGINATOR_ROWS });
  protected readonly isRefreshing = computed(() => this.isLoading() && !this.isInitialLoading());
}
