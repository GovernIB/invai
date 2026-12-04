import { ReportColumnDefinition, ReportSection } from './reports.model';

const NAME = { wrap: true, minWidth: '12rem' } as const;
const CATALOG = { wrap: true, minWidth: '10rem' } as const;
const TEXT = { wrap: true, minWidth: '14rem', maxWidth: '32rem' } as const;
const LIST = { wrap: true, minWidth: '16rem', maxWidth: '32rem' } as const;
const COMPACT = { minWidth: '7rem' } as const;

const inSection = (
  section: ReportSection,
  columns: readonly Omit<ReportColumnDefinition, 'section'>[],
): ReportColumnDefinition[] => columns.map((column) => ({ ...column, section }));

/**
 * Every column of the applications report, in the order of the CSV and in the section the CSV
 * files it under. The paths are the ones `ApplicationReportCsvWriter` reads, so a cell shows what
 * the exported file will contain; the header comes from `GET report/application/columns`.
 */
export const REPORT_COLUMN_DEFINITIONS: readonly ReportColumnDefinition[] = [
  // Aplicació
  ...inSection('application', [
    { key: 'id', paths: ['id'], sortBy: 'id', ...COMPACT, minWidth: '5rem' },
    { key: 'code', paths: ['code'], sortBy: 'code', ...COMPACT },
    { key: 'prefix', paths: ['prefix'], sortBy: 'prefix', ...COMPACT },
    { key: 'name', paths: ['name'], sortBy: 'name', ...NAME },
    { key: 'description', paths: ['description'], ...TEXT },
    { key: 'status', paths: ['status'], sortBy: 'status.name', ...COMPACT },
    { key: 'expirationDate', paths: ['expirationDate'], sortBy: 'expirationDate', ...COMPACT },
    { key: 'dir3Mismatch', paths: ['dir3Mismatch'], sortBy: 'dir3Mismatch', ...COMPACT },
    { key: 'category', paths: ['category.name'], sortBy: 'category.name', ...CATALOG },
    { key: 'systemType', paths: ['systemType.name'], sortBy: 'systemType.name', ...CATALOG },
    { key: 'field', paths: ['field.name'], sortBy: 'field.name', ...CATALOG },
    { key: 'commission', paths: ['commission.name'], sortBy: 'csCommission.name', ...CATALOG },
    // The back-end can only sort by the code of the unit; its name is resolved from DIR3CAIB.
    { key: 'admUnit', paths: ['admUnit.name'], sortBy: 'admUnitCode', ...NAME },
  ]),
  // Responsables i autoritzats
  ...inSection('responsibles', [
    {
      key: 'responsibles',
      list: 'responsibles',
      paths: [
        'responsibleType.name',
        'person.firstName',
        'person.lastName',
        'person.email',
        'jobTitle',
      ],
      ...LIST,
    },
    {
      key: 'authorizeds',
      list: 'authorizeds',
      paths: ['person.firstName', 'person.lastName', 'person.email', 'authorizationTypes.name'],
      ...LIST,
    },
  ]),
  // Sistemes i bases de dades
  ...inSection('systems', [
    { key: 'systemDatabaseObservation', paths: ['systemDatabase.observation'], ...TEXT },
    {
      key: 'systems',
      list: 'systems',
      paths: ['system.server.name', 'system.instance', 'system.version'],
      ...LIST,
    },
    {
      key: 'databases',
      list: 'databases',
      paths: ['database.service', 'database.server.name', 'database.server.environment.name'],
      ...LIST,
    },
  ]),
  // Desenvolupament
  ...inSection('development', [
    { key: 'developmentEnvironment', paths: ['development.environment.name'], ...CATALOG },
    { key: 'developmentModality', paths: ['development.modality.name'], ...CATALOG },
    { key: 'developmentCode', paths: ['development.code'], ...COMPACT },
    {
      key: 'developmentStandardAdaption',
      paths: ['development.standardAdaption.name'],
      ...CATALOG,
    },
    { key: 'developmentRevisionDate', paths: ['development.revisionDate'], ...COMPACT },
    { key: 'developmentObservation', paths: ['development.observation'], ...TEXT },
    {
      key: 'providers',
      list: 'providers',
      paths: ['companyName', 'role.name', 'startDate', 'expireDate'],
      ...LIST,
    },
    {
      key: 'technologies',
      list: 'technologies',
      paths: ['layer.name', 'technology.name', 'version', 'architecture'],
      ...LIST,
    },
  ]),
  // Seguretat
  ...inSection('security', [
    { key: 'securityObservation', paths: ['security.observation'], ...TEXT },
    {
      key: 'ensClassifications',
      list: 'ensClassifications',
      paths: [
        'identityProvider.name',
        'ensSubject.name',
        'personalDataProcessing.name',
        'overallGrade.name',
        'approvalDate',
      ],
      ...LIST,
    },
    {
      key: 'measures',
      list: 'measures',
      paths: ['type.name', 'ensRequirement.name', 'description'],
      ...LIST,
    },
    { key: 'risks', list: 'risks', paths: ['level.name', 'field.name', 'description'], ...LIST },
    {
      key: 'roles',
      list: 'roles',
      paths: ['securityRole.name', 'securityRole.system', 'validationStatus'],
      ...LIST,
    },
    {
      key: 'webContexts',
      list: 'webContexts',
      paths: ['webContext.name', 'field.name', 'url', 'validated'],
      ...LIST,
    },
  ]),
  // Accessibilitat
  ...inSection('accessibility', [
    { key: 'accessibilityCompliance', paths: ['accessibility.compliance.name'], ...CATALOG },
    {
      key: 'accessibilitySegment',
      paths: ['accessibility.classificationSegment.name'],
      ...CATALOG,
    },
    { key: 'accessibilityPublicUrl', paths: ['accessibility.publicUrl'], ...TEXT },
    {
      key: 'accessibilityMobileApplication',
      paths: ['accessibility.mobileApplication'],
      ...COMPACT,
    },
    {
      key: 'accessibilityMobileApplicationName',
      paths: ['accessibility.mobileApplicationName'],
      ...CATALOG,
    },
    {
      key: 'accessibilityNonAccessibleContent',
      paths: ['accessibility.nonAccessibleContent'],
      ...TEXT,
    },
    { key: 'accessibilityObservations', paths: ['accessibility.observations'], ...TEXT },
    { key: 'accessibilityExpireDate', paths: ['accessibility.expireDate'], ...COMPACT },
  ]),
  // Dades
  ...inSection('data', [
    { key: 'dataObservation', paths: ['data.observation'], ...TEXT },
    { key: 'dataOpenDataUrl', paths: ['data.openDataUrl'], ...TEXT },
    { key: 'dataReuseUrl', paths: ['data.reuseUrl'], ...TEXT },
  ]),
  // Integració
  ...inSection('integration', [
    { key: 'integrationObservation', paths: ['integration.observation'], ...TEXT },
    {
      key: 'connections',
      list: 'connections',
      paths: ['externalSystem.name', 'application.name', 'technology.name', 'username'],
      ...LIST,
    },
  ]),
  // Documentació
  ...inSection('documentation', [
    {
      key: 'documents',
      list: 'documents',
      paths: [
        'title',
        'category.name',
        'subcategory.name',
        'status.name',
        'versionLabel',
        'mimeType.name',
      ],
      ...LIST,
    },
    { key: 'links', list: 'links', paths: ['title', 'category.name', 'url'], ...LIST },
  ]),
];

/** Columns that cannot be hidden: they identify the application. */
export const REPORT_REQUIRED_COLUMN_KEYS = ['code', 'name'];

/** Columns shown when the page opens; the others are offered in the column selector. */
export const REPORT_DEFAULT_COLUMN_KEYS = [
  'code',
  'prefix',
  'name',
  'category',
  'field',
  'admUnit',
  'status',
  'responsibles',
  'systems',
  'databases',
  'technologies',
];
