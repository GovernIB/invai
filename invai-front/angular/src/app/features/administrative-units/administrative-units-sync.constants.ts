import { KeyLabel } from '@models/table.model';

import {
  AdministrativeUnitSyncDifferenceField,
  AdministrativeUnitSyncDifferenceType,
  AdministrativeUnitSyncResult,
  AdministrativeUnitSyncType,
} from './administrative-units.model';

export const ADMINISTRATIVE_UNIT_SYNC_TYPE_LABELS: Readonly<
  Record<AdministrativeUnitSyncType, string>
> = {
  [AdministrativeUnitSyncType.MANUAL]: $localize`:@@administrativeUnitSyncTypeManual:Manual`,
  [AdministrativeUnitSyncType.AUTOMATED]: $localize`:@@administrativeUnitSyncTypeAutomated:Automàtica`,
};

export const ADMINISTRATIVE_UNIT_SYNC_RESULT_LABELS: Readonly<
  Record<AdministrativeUnitSyncResult, string>
> = {
  [AdministrativeUnitSyncResult.RUNNING]: $localize`:@@administrativeUnitSyncResultRunning:En curs`,
  [AdministrativeUnitSyncResult.OK]: $localize`:@@administrativeUnitSyncResultOk:Correcta`,
  [AdministrativeUnitSyncResult.KO]: $localize`:@@administrativeUnitSyncResultKo:Fallida`,
};

export const ADMINISTRATIVE_UNIT_SYNC_DIFFERENCE_TYPE_OPTIONS: {
  value: AdministrativeUnitSyncDifferenceType;
  label: string;
}[] = [
  {
    value: AdministrativeUnitSyncDifferenceType.ADDED,
    label: $localize`:@@administrativeUnitSyncDifferenceAdded:Afegida`,
  },
  {
    value: AdministrativeUnitSyncDifferenceType.MODIFIED,
    label: $localize`:@@administrativeUnitSyncDifferenceModified:Modificada`,
  },
  {
    value: AdministrativeUnitSyncDifferenceType.REMOVED,
    label: $localize`:@@administrativeUnitSyncDifferenceRemoved:Eliminada`,
  },
];

export const ADMINISTRATIVE_UNIT_SYNC_DIFFERENCE_FIELD_LABELS: Readonly<
  Record<AdministrativeUnitSyncDifferenceField, string>
> = {
  [AdministrativeUnitSyncDifferenceField.NAME]: $localize`:@@administrativeUnitSyncFieldName:Denominació`,
  [AdministrativeUnitSyncDifferenceField.NAME_COOFFICIAL]: $localize`:@@administrativeUnitSyncFieldNameCoofficial:Denominació cooficial`,
  [AdministrativeUnitSyncDifferenceField.PARENT_CODE]: $localize`:@@administrativeUnitSyncFieldParentCode:Unitat superior`,
  [AdministrativeUnitSyncDifferenceField.LEVEL]: $localize`:@@administrativeUnitSyncFieldLevel:Nivell`,
  [AdministrativeUnitSyncDifferenceField.STATE]: $localize`:@@administrativeUnitSyncFieldState:Estat`,
  [AdministrativeUnitSyncDifferenceField.VERSION]: $localize`:@@administrativeUnitSyncFieldVersion:Versió`,
};

export const ADMINISTRATIVE_UNIT_SYNC_DIFFERENCES_COLUMNS: KeyLabel[] = [
  {
    key: 'unitCode',
    label: $localize`:@@administrativeUnitSyncColumnCode:Codi`,
    sortBy: 'unitCode',
    minWidth: '9rem',
  },
  {
    key: 'unitName',
    label: $localize`:@@administrativeUnitSyncColumnName:Unitat orgànica`,
    sortBy: 'unitName',
    wrap: true,
    maxWidth: '24rem',
    minWidth: '17rem',
  },
  {
    key: 'type',
    label: $localize`:@@administrativeUnitSyncColumnType:Canvi`,
    sortBy: 'type',
    minWidth: '8rem',
  },
  {
    key: 'field',
    label: $localize`:@@administrativeUnitSyncColumnField:Camp`,
    minWidth: '11rem',
  },
  {
    key: 'oldValue',
    label: $localize`:@@administrativeUnitSyncColumnOldValue:Valor anterior`,
    wrap: true,
    maxWidth: '24rem',
    minWidth: '12rem',
  },
  {
    key: 'newValue',
    label: $localize`:@@administrativeUnitSyncColumnNewValue:Valor nou`,
    wrap: true,
    maxWidth: '24rem',
    minWidth: '12rem',
  },
];
