export const REPORTS_TITLE = $localize`:@@reportsTitle:Informe d'aplicacions`;
export const REPORTS_QUICK_SEARCH_ARIA_LABEL = $localize`:@@reportsQuickSearchAriaLabel:Cerca ràpida d'aplicacions a l'informe`;
export const REPORTS_EXPORT_ARIA_LABEL = $localize`:@@reportsExportAriaLabel:Exporta l'informe a CSV`;
export const REPORTS_LOAD_ERROR_SUMMARY = $localize`:@@reportsLoadErrorSummary:Error`;
export const REPORTS_LOAD_ERROR_DETAIL = $localize`:@@reportsLoadErrorDetail:No s'ha pogut carregar l'informe.`;
export const REPORTS_OPTIONS_ERROR_DETAIL = $localize`:@@reportsOptionsErrorDetail:No s'han pogut carregar algunes opcions dels filtres.`;
export const REPORTS_PERSON_SEARCH_ERROR_DETAIL = $localize`:@@reportsPersonSearchErrorDetail:No s'han pogut cercar les persones.`;
export const REPORTS_EXPORT_ERROR_DETAIL = $localize`:@@reportsExportErrorDetail:No s'ha pogut exportar l'informe.`;
export const REPORTS_EXPORT_EMPTY_SUMMARY = $localize`:@@reportsExportEmptySummary:Informació`;
export const REPORTS_EXPORT_EMPTY_DETAIL = $localize`:@@reportsExportEmptyDetail:No hi ha cap aplicació per exportar amb els filtres aplicats.`;
export const REPORTS_YES = $localize`:@@reportsYes:Sí`;
export const REPORTS_NO = $localize`:@@reportsNo:No`;
export const REPORTS_SEARCHING = $localize`:@@reportsSearching:Cercant…`;
export const REPORTS_NO_RESULTS = $localize`:@@reportsNoResults:Sense resultats`;
export const REPORTS_GROUP_ACTIVE_FILTERS = (count: number) =>
  count === 1
    ? $localize`:@@reportsGroupActiveFiltersOne:1 filtre aplicat`
    : $localize`:@@reportsGroupActiveFiltersMany:${count}:count: filtres aplicats`;

/** Labels of the role validation states, which the report sends as codes. */
export const REPORTS_VALIDATION_STATUS_LABELS: Record<string, string> = {
  VALIDATED: $localize`:@@reportsValidationValidated:Validat`,
  NOT_VALIDATED: $localize`:@@reportsValidationNotValidated:Pendent de validar`,
  MANUAL: $localize`:@@reportsValidationManual:Validat manualment`,
  NOT_APPLY: $localize`:@@reportsValidationNotApply:No aplica`,
};

export const REPORTS_GROUP_TITLES = {
  application: $localize`:@@reportsGroupApplication:Aplicació`,
  responsibles: $localize`:@@reportsGroupResponsibles:Responsables i autoritzats`,
  systems: $localize`:@@reportsGroupSystems:Sistemes i bases de dades`,
  development: $localize`:@@reportsGroupDevelopment:Desenvolupament`,
  security: $localize`:@@reportsGroupSecurity:Seguretat`,
  accessibility: $localize`:@@reportsGroupAccessibility:Accessibilitat`,
  data: $localize`:@@reportsGroupData:Dades`,
  integration: $localize`:@@reportsGroupIntegration:Integració`,
  documentation: $localize`:@@reportsGroupDocumentation:Documentació`,
};

export const REPORTS_FILTER_LABELS = {
  // Aplicació
  prefix: $localize`:@@reportsFilterPrefix:Prefix`,
  applicationName: $localize`:@@reportsFilterApplicationName:Nom de l'aplicació`,
  description: $localize`:@@reportsFilterDescription:Descripció`,
  categoryIds: $localize`:@@reportsFilterCategories:Categories`,
  systemTypeIds: $localize`:@@reportsFilterSystemTypes:Sistemes d'informació`,
  fieldIds: $localize`:@@reportsFilterFields:Àmbits`,
  commissionIds: $localize`:@@reportsFilterCommissions:Comissions informàtiques`,
  admUnitCodes: $localize`:@@reportsFilterAdmUnits:Unitats administratives`,
  status: $localize`:@@reportsFilterStatus:Estat`,
  incomplete: $localize`:@@reportsFilterIncomplete:Dades incompletes`,
  responsibleIds: $localize`:@@reportsFilterResponsibles:Responsables`,
  serverIds: $localize`:@@reportsFilterServers:Servidors`,
  databaseIds: $localize`:@@reportsFilterDatabases:Bases de dades`,
  environmentIds: $localize`:@@reportsFilterEnvironments:Entorns`,
  // Responsables i autoritzats
  responsibleTypeIds: $localize`:@@reportsFilterResponsibleTypes:Tipus de responsable`,
  responsibleSearch: $localize`:@@reportsFilterResponsibleSearch:Responsable (nom o correu)`,
  authorizedPersonIds: $localize`:@@reportsFilterAuthorizedPersons:Autoritzats`,
  authorizedSearch: $localize`:@@reportsFilterAuthorizedSearch:Autoritzat (nom o correu)`,
  // Sistemes i bases de dades
  systemIds: $localize`:@@reportsFilterSystems:Sistemes`,
  systemSearch: $localize`:@@reportsFilterSystemSearch:Sistema (servidor, instància o versió)`,
  databaseSearch: $localize`:@@reportsFilterDatabaseSearch:Base de dades (servidor, entorn o servei)`,
  // Desenvolupament
  hasDevelopment: $localize`:@@reportsFilterHasDevelopment:Amb dades de desenvolupament`,
  providerSearch: $localize`:@@reportsFilterProviderSearch:Proveïdor`,
  technologySearch: $localize`:@@reportsFilterTechnologySearch:Tecnologia`,
  // Seguretat
  identityProviderIds: $localize`:@@reportsFilterIdentityProviders:Proveïdors d'identitat`,
  ensSubjectIds: $localize`:@@reportsFilterEnsSubjects:Matèries ENS`,
  personalDataProcessingIds: $localize`:@@reportsFilterPersonalDataProcessings:Tractaments de dades personals`,
  measureTypeIds: $localize`:@@reportsFilterMeasureTypes:Tipus de mesura`,
  ensRequirementIds: $localize`:@@reportsFilterEnsRequirements:Requisits ENS`,
  measureSearch: $localize`:@@reportsFilterMeasureSearch:Mesura (tipus o requisit)`,
  riskLevelIds: $localize`:@@reportsFilterRiskLevels:Nivells de risc`,
  riskFieldIds: $localize`:@@reportsFilterRiskFields:Àmbits de risc`,
  riskSearch: $localize`:@@reportsFilterRiskSearch:Risc (àmbit o nivell)`,
  securityRoleName: $localize`:@@reportsFilterSecurityRoleName:Nom del rol`,
  securityRoleSystem: $localize`:@@reportsFilterSecurityRoleSystem:Sistema del rol`,
  securityRoleSearch: $localize`:@@reportsFilterSecurityRoleSearch:Rol (nom o descripció)`,
  webContextIds: $localize`:@@reportsFilterWebContexts:Contextos web`,
  webContextFieldIds: $localize`:@@reportsFilterWebContextFields:Àmbits del context web`,
  webContextUrl: $localize`:@@reportsFilterWebContextUrl:URL del context web`,
  webContextSearch: $localize`:@@reportsFilterWebContextSearch:Context web (nom, àmbit o URL)`,
  // Accessibilitat
  hasAccessibility: $localize`:@@reportsFilterHasAccessibility:Amb dades d'accessibilitat`,
  // Dades
  hasData: $localize`:@@reportsFilterHasData:Amb dades obertes o de reutilització`,
  // Integració
  hasIntegration: $localize`:@@reportsFilterHasIntegration:Amb connexions d'integració`,
  integrationExternalSystemIds: $localize`:@@reportsFilterExternalSystems:Sistemes externs`,
  integrationTechnologyIds: $localize`:@@reportsFilterIntegrationTechnologies:Tecnologies d'integració`,
  // Documentació
  documentSearch: $localize`:@@reportsFilterDocumentSearch:Títol del document`,
  documentCategoryIds: $localize`:@@reportsFilterDocumentCategories:Categories de document`,
  documentSubcategoryIds: $localize`:@@reportsFilterDocumentSubcategories:Subcategories de document`,
  documentStatusIds: $localize`:@@reportsFilterDocumentStatuses:Estats del document`,
  documentMimeTypeIds: $localize`:@@reportsFilterDocumentMimeTypes:Tipus de fitxer`,
  linkTitle: $localize`:@@reportsFilterLinkTitle:Títol de l'enllaç`,
  linkDescription: $localize`:@@reportsFilterLinkDescription:Descripció de l'enllaç`,
  linkCategoryIds: $localize`:@@reportsFilterLinkCategories:Categories d'enllaç`,
  linkUrl: $localize`:@@reportsFilterLinkUrl:URL de l'enllaç`,
};
