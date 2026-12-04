export const ADMINISTRATIVE_UNITS_SYNC_TEXTS = {
  title: $localize`:@@administrativeUnitsSyncTitle:Sincronització amb DIR3CAIB`,
  synchronize: $localize`:@@administrativeUnitsSyncButton:Sincronitzar ara`,
  synchronizing: $localize`:@@administrativeUnitsSyncButtonRunning:Sincronitzant…`,
  progress: $localize`:@@administrativeUnitsSyncProgress:Sincronitzant les unitats orgàniques amb DIR3CAIB. Pot tardar uns segons.`,
  lastSync: $localize`:@@administrativeUnitsSyncLast:Última sincronització`,
  noSync: $localize`:@@administrativeUnitsSyncNone:Encara no s'ha fet cap sincronització.`,
  lastLoadError: $localize`:@@administrativeUnitsSyncLastLoadError:No s'ha pogut consultar l'última sincronització.`,
  startedAt: $localize`:@@administrativeUnitsSyncStartedAt:Inici`,
  finishedAt: $localize`:@@administrativeUnitsSyncFinishedAt:Fi`,
  type: $localize`:@@administrativeUnitsSyncType:Tipus`,
  executedBy: $localize`:@@administrativeUnitsSyncExecutedBy:Llançada per`,
  result: $localize`:@@administrativeUnitsSyncResult:Resultat`,
  failureReason: $localize`:@@administrativeUnitsSyncFailureReason:Motiu`,
  added: $localize`:@@administrativeUnitsSyncAdded:Unitats afegides`,
  modified: $localize`:@@administrativeUnitsSyncModified:Unitats modificades`,
  removed: $localize`:@@administrativeUnitsSyncRemoved:Unitats eliminades`,
  differences: $localize`:@@administrativeUnitsSyncDifferences:Canvis de l'última sincronització`,
  noChanges: $localize`:@@administrativeUnitsSyncNoChanges:La sincronització no ha trobat cap canvi.`,
  // Names the filters toggle after what it filters.
  differencesFilters: $localize`:@@administrativeUnitsSyncDifferencesFilters:Filtres dels canvis`,
  differenceType: $localize`:@@administrativeUnitsSyncDifferenceType:Tipus de canvi`,
  errorSummary: $localize`:@@administrativeUnitsSyncErrorSummary:Error`,
  syncError: $localize`:@@administrativeUnitsSyncError:No s'han pogut sincronitzar les unitats orgàniques.`,
  differencesLoadError: $localize`:@@administrativeUnitsSyncDifferencesLoadError:No s'han pogut carregar els canvis de la sincronització.`,
  successSummary: $localize`:@@administrativeUnitsSyncSuccessSummary:Sincronització completada`,
};

export const ADMINISTRATIVE_UNITS_SYNC_SUCCESS_DETAIL = (
  added: number,
  modified: number,
  removed: number,
) =>
  $localize`:@@administrativeUnitsSyncSuccessDetail:Unitats afegides: ${added}. Modificades: ${modified}. Eliminades: ${removed}.`;
