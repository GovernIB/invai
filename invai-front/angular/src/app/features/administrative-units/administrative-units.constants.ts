import { MAINTENANCES_ROUTES_LOC } from '@features/maintenances/maintenances.routes.i18n';
import { KeyLabel } from '@models/table.model';

import { AdministrativeUnitStateCode } from './administrative-units.model';
import { ADMINISTRATIVE_UNITS_ROUTES_LOC } from './administrative-units.routes.i18n';

/** The list of units, the first tab of the maintenances (/manteniments/unitats-organiques). */
export const ADMINISTRATIVE_UNITS_LIST_COMMANDS: readonly string[] = [
  '/',
  MAINTENANCES_ROUTES_LOC.BASE,
  ADMINISTRATIVE_UNITS_ROUTES_LOC.BASE,
];

/** The list opens on the valid units; clearing the state filter lists every state. */
export const ADMINISTRATIVE_UNITS_DEFAULT_STATE = AdministrativeUnitStateCode.VALID;

/**
 * The back-end leaves the root unit (level 1, the Govern) out unless asked for. The directory of
 * organizational units lists the whole tree, root included.
 */
export const ADMINISTRATIVE_UNITS_LIST_MIN_LEVEL = 1;

/**
 * Hierarchy level of the departments (Conselleries), as the back-end configures it
 * (es.caib.invai.dir3caib.department-hierarchy-level). The detail shows a unit's department as its
 * root unit ("Unitat orgànica arrel").
 */
export const ADMINISTRATIVE_UNITS_DEPARTMENT_LEVEL = 2;

export const ADMINISTRATIVE_UNIT_STATE_OPTIONS: {
  value: AdministrativeUnitStateCode;
  label: string;
}[] = [
  {
    value: AdministrativeUnitStateCode.VALID,
    label: $localize`:@@administrativeUnitStateValid:Vigent`,
  },
  {
    value: AdministrativeUnitStateCode.EXTINCT,
    label: $localize`:@@administrativeUnitStateExtinct:Extingida`,
  },
  {
    value: AdministrativeUnitStateCode.ANNULLED,
    label: $localize`:@@administrativeUnitStateAnnulled:Anul·lada`,
  },
  {
    value: AdministrativeUnitStateCode.TRANSITORY,
    label: $localize`:@@administrativeUnitStateTransitory:Transitòria`,
  },
];

export const ADMINISTRATIVE_UNITS_TABLE_COLUMNS: KeyLabel[] = [
  // Wide enough for the disclosure button and the indentation of the first levels of the tree.
  { key: 'code', label: $localize`:@@administrativeUnitsColumnCode:Codi`, minWidth: '14rem' },
  {
    key: 'name',
    label: $localize`:@@administrativeUnitsColumnName:Denominació`,
    wrap: true,
    maxWidth: '24rem',
    minWidth: '17rem',
  },
  {
    key: 'status',
    label: $localize`:@@administrativeUnitsColumnState:Estat`,
    minWidth: '8rem',
  },
  {
    key: 'level',
    label: $localize`:@@administrativeUnitsColumnLevel:Nivell`,
    minWidth: '6rem',
  },
  {
    key: 'parentCode',
    label: $localize`:@@administrativeUnitsColumnParent:Unitat superior`,
    minWidth: '10rem',
  },
];
