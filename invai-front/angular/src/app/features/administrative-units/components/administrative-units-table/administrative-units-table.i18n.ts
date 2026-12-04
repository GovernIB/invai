export const ADMINISTRATIVE_UNITS_TABLE_VERSION_LABEL = (version: number) =>
  $localize`:@@administrativeUnitsVersion:versió ${version}`;
export const ADMINISTRATIVE_UNITS_TABLE_LEVEL_LABEL = (level: number) =>
  $localize`:@@administrativeUnitsLevel:nivell ${level}`;
// Names the disclosure button of a unit; its expanded state is announced by aria-expanded.
export const ADMINISTRATIVE_UNITS_TABLE_CHILDREN_LABEL = (name: string) =>
  $localize`:@@administrativeUnitsChildren:Unitats dependents de ${name}`;
export const ADMINISTRATIVE_UNITS_TABLE_ACTIONS_LABEL = (name: string) =>
  $localize`:@@administrativeUnitsActions:Obrir les accions de ${name}`;
export const ADMINISTRATIVE_UNITS_TABLE_VIEW_LABEL = $localize`:@@administrativeUnitsView:Consulta`;
