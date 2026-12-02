import { ApplicationStatus, ApplicationStatusCode } from '@features/applications/applications.model';

/**
 * A record of an application tab inside a report row. The report reuses the output DTO of each
 * tab, and the front only reads it through the paths of the report columns, so its fields are not
 * typed one by one.
 */
export type ApplicationReportRecord = Readonly<Record<string, unknown>>;

/**
 * One row of `GET report/application/all`: an application and, tab by tab, its active records. A
 * tab with no record comes back `null` (a single record) or empty (a list).
 */
export interface ApplicationReportRow {
  id: number;
  code: string | null;
  prefix: string | null;
  name: string | null;
  description: string | null;
  status: ApplicationStatusCode | null;
  expirationDate: string | null;
  dir3Mismatch: boolean;
  category: ApplicationReportRecord | null;
  systemType: ApplicationReportRecord | null;
  field: ApplicationReportRecord | null;
  commission: ApplicationReportRecord | null;
  admUnit: ApplicationReportRecord | null;
  responsibles: ApplicationReportRecord[];
  authorizeds: ApplicationReportRecord[];
  systemDatabase: ApplicationReportRecord | null;
  systems: ApplicationReportRecord[];
  databases: ApplicationReportRecord[];
  development: ApplicationReportRecord | null;
  providers: ApplicationReportRecord[];
  technologies: ApplicationReportRecord[];
  security: ApplicationReportRecord | null;
  ensClassifications: ApplicationReportRecord[];
  measures: ApplicationReportRecord[];
  risks: ApplicationReportRecord[];
  roles: ApplicationReportRecord[];
  webContexts: ApplicationReportRecord[];
  accessibility: ApplicationReportRecord | null;
  data: ApplicationReportRecord | null;
  integration: ApplicationReportRecord | null;
  connections: ApplicationReportRecord[];
  documents: ApplicationReportRecord[];
  links: ApplicationReportRecord[];
}

/**
 * Section of the report: the application itself or one of its tabs (`ReportSection` in the
 * back-end). Every column and filter belongs to one, and the user only gets the sections they can
 * read in the tabs (see `reports.permissions.ts`).
 */
export type ReportSection =
  | 'application'
  | 'responsibles'
  | 'systems'
  | 'development'
  | 'security'
  | 'accessibility'
  | 'data'
  | 'integration'
  | 'documentation';

/**
 * A column of `GET report/application/columns`: its key and its header in the request language.
 * The back-end only lists the columns of the sections the user can read.
 */
export interface ApplicationReportColumn {
  key: string;
  name: string;
}

/**
 * Filters of the report (`ApplicationReportCriteria` in the back-end). Every filter is optional; a
 * list takes several values and an application matches any of them.
 */
export interface ApplicationReportCriteria {
  // Aplicació
  prefix?: string;
  applicationName?: string;
  description?: string;
  incomplete?: boolean;
  quickSearch?: string;
  categoryIds?: number[];
  systemTypeIds?: number[];
  fieldIds?: number[];
  commissionIds?: number[];
  admUnitCodes?: string[];
  statusIds?: ApplicationStatus[];
  responsibleIds?: number[];
  databaseIds?: number[];
  serverIds?: number[];
  environmentIds?: number[];
  // Responsables i autoritzats
  responsibleTypeIds?: number[];
  responsibleSearch?: string;
  authorizedPersonIds?: number[];
  authorizedSearch?: string;
  // Sistemes i bases de dades
  systemIds?: number[];
  systemSearch?: string;
  databaseSearch?: string;
  // Desenvolupament
  hasDevelopment?: boolean;
  providerSearch?: string;
  technologySearch?: string;
  // Seguretat
  identityProviderIds?: number[];
  ensSubjectIds?: number[];
  personalDataProcessingIds?: number[];
  measureTypeIds?: number[];
  ensRequirementIds?: number[];
  measureSearch?: string;
  riskLevelIds?: number[];
  riskFieldIds?: number[];
  riskSearch?: string;
  // `securityRoleIds` exists in the back-end, but each role assignment has its own id and no
  // endpoint lists them, so the front offers the role text filters instead.
  securityRoleIds?: number[];
  securityRoleName?: string;
  securityRoleSystem?: string;
  securityRoleSearch?: string;
  webContextIds?: number[];
  webContextFieldIds?: number[];
  webContextUrl?: string;
  webContextSearch?: string;
  // Accessibilitat
  hasAccessibility?: boolean;
  // Dades
  hasData?: boolean;
  // Integració
  hasIntegration?: boolean;
  integrationExternalSystemIds?: number[];
  integrationTechnologyIds?: number[];
  // Documentació
  documentSearch?: string;
  documentCategoryIds?: number[];
  documentSubcategoryIds?: number[];
  documentStatusIds?: number[];
  documentMimeTypeIds?: number[];
  linkTitle?: string;
  linkDescription?: string;
  linkCategoryIds?: number[];
  linkUrl?: string;
}

/** The CSV the back-end writes for an export, with the file name it suggests. */
export interface ApplicationReportFile {
  blob: Blob;
  fileName: string;
}

/** How a report column reads its value; mirrors `ApplicationReportCsvWriter.COLUMNS`. */
export interface ReportColumnDefinition {
  /** Key of the column, as `GET columns` lists it and the export takes it. */
  key: string;
  /** Section the column belongs to; only who can read it gets the column. */
  section: ReportSection;
  /** Attribute of the row holding a list; the paths are then read from each of its items. */
  list?: keyof ApplicationReportRow;
  /** Dot paths read from the row (or from each item of the list). */
  paths: string[];
  /** Sort path the back-end understands; only fields of the application itself can be sorted. */
  sortBy?: string;
  wrap?: boolean;
  minWidth?: string;
  maxWidth?: string;
}

/** A rendered cell: plain text, the items of a list, or the application status. */
export type ReportCell =
  | { kind: 'text'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'status'; status: ApplicationStatus | null };

/** A report row ready for the table: every column already rendered. */
export interface ReportTableRow {
  id: number;
  cells: Readonly<Record<string, ReportCell>>;
}
