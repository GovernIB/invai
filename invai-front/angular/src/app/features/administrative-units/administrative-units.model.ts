import { PageParams } from '@models/page.model';

/** State codes DIR3CAIB gives a unit: V valid, E extinct, A annulled, T transitory. */
export enum AdministrativeUnitStateCode {
  VALID = 'V',
  EXTINCT = 'E',
  ANNULLED = 'A',
  TRANSITORY = 'T',
}

/**
 * State of a unit as the back-end sends it: the DIR3CAIB code and its text in the request language.
 * The code stays a string because DIR3CAIB may add states the front-end doesn't know yet.
 */
export interface AdministrativeUnitState {
  code: string;
  name: string;
}

export interface AdministrativeUnit {
  code: string;
  name: string;
  parentCode: string | null;
  level: number | null;
  // The back-end always sends both; a unit rebuilt from an application's stored code has neither.
  state?: AdministrativeUnitState | null;
  version?: number | null;
}

/** GET adm-unit/{code}: the unit, the units above it and its valid direct children. */
export interface AdministrativeUnitDetail extends AdministrativeUnit {
  /** From the root of the tree down to the superior unit; empty for the root. */
  ancestors: AdministrativeUnit[];
  /** Only the valid (V) ones, ordered by name. */
  children: AdministrativeUnit[];
}

/** Who launched a synchronization with DIR3CAIB: a user or the back-end scheduler. */
export enum AdministrativeUnitSyncType {
  MANUAL = 'MANUAL',
  AUTOMATED = 'AUTOMATED',
}

/** RUNNING until it ends; KO leaves the units as they were, with the reason registered. */
export enum AdministrativeUnitSyncResult {
  RUNNING = 'RUNNING',
  OK = 'OK',
  KO = 'KO',
}

/**
 * One run of the synchronization of the units with DIR3CAIB (`AdmUnitSyncOutputDTO`). The dates are
 * the back-end's `LocalDateTime`, with no time zone (Europe/Madrid).
 */
export interface AdministrativeUnitSync {
  id: number;
  type: AdministrativeUnitSyncType;
  startedAt: string;
  /** `null` while it is running. */
  finishedAt: string | null;
  result: AdministrativeUnitSyncResult;
  /** Only for KO, as the back-end writes it (not translated). */
  failureReason: string | null;
  /** The counts are `null` until the run is OK. */
  addedCount: number | null;
  modifiedCount: number | null;
  removedCount: number | null;
  executedBy: string | null;
}

export enum AdministrativeUnitSyncDifferenceType {
  ADDED = 'ADDED',
  REMOVED = 'REMOVED',
  MODIFIED = 'MODIFIED',
}

/** Field of a unit that a synchronization found changed. */
export enum AdministrativeUnitSyncDifferenceField {
  NAME = 'NAME',
  NAME_COOFFICIAL = 'NAME_COOFFICIAL',
  PARENT_CODE = 'PARENT_CODE',
  LEVEL = 'LEVEL',
  STATE = 'STATE',
  VERSION = 'VERSION',
}

/**
 * A unit added or removed, or one field of a unit modified, by a synchronization
 * (`AdmUnitSyncDiffOutputDTO`). `field` and both values only come with MODIFIED; the values are
 * strings as the back-end stores them (a state is its code, such as `V`).
 */
export interface AdministrativeUnitSyncDifference {
  unitCode: string;
  unitName: string;
  type: AdministrativeUnitSyncDifferenceType;
  field: AdministrativeUnitSyncDifferenceField | null;
  oldValue: string | null;
  newValue: string | null;
}

export interface AdministrativeUnitSyncDifferencePageParams extends PageParams {
  /** Omitted means every kind of difference. */
  type?: AdministrativeUnitSyncDifferenceType;
}

/** Filters of the units, for a page (`GET adm-unit`) and for the whole tree (`GET adm-unit/tree`). */
export interface AdministrativeUnitFilterParams {
  search?: string;
  /** Omitted means every state. */
  state?: AdministrativeUnitStateCode;
  /** Only the direct children of this unit. */
  parentCode?: string;
  /** Lowest hierarchy level listed; the back-end defaults it to the department level (2). */
  minLevel?: number;
}

export interface AdministrativeUnitPageParams extends PageParams, AdministrativeUnitFilterParams {}

/** A unit of `GET adm-unit/tree` with the units below it that the tree includes, by name. */
export interface AdministrativeUnitTreeNode extends AdministrativeUnit {
  /** Empty for a leaf. */
  children: AdministrativeUnitTreeNode[];
}

/**
 * `GET adm-unit/tree`: the top units (whose superior unit is not in the tree), ordered by name. The
 * list is named `admUnit` in the back-end, in the singular.
 */
export interface AdministrativeUnitTreeResponse {
  admUnit: AdministrativeUnitTreeNode[] | null;
}
