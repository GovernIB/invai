import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { ApplicationStatus } from '@features/applications/applications.model';

import { ApplicationReportCriteria } from '../reports.model';

/**
 * A chosen option of a remote catalog: the id of a person or the code of an administrative unit,
 * with its label for the chip. Not `value`: p-autocomplete would then keep only that in the form
 * (PrimeNG's getOptionValue), losing the label and leaving `toReportCriteria` nothing to read.
 */
export interface ReportRemoteOption<TId extends string | number = number> {
  id: TId;
  label: string;
}

type TextKeys =
  | 'prefix'
  | 'applicationName'
  | 'description'
  | 'responsibleSearch'
  | 'authorizedSearch'
  | 'systemSearch'
  | 'databaseSearch'
  | 'providerSearch'
  | 'technologySearch'
  | 'measureSearch'
  | 'riskSearch'
  | 'securityRoleName'
  | 'securityRoleSystem'
  | 'securityRoleSearch'
  | 'webContextUrl'
  | 'webContextSearch'
  | 'documentSearch'
  | 'linkTitle'
  | 'linkDescription'
  | 'linkUrl';

type FlagKeys = 'incomplete' | 'hasDevelopment' | 'hasAccessibility' | 'hasData' | 'hasIntegration';

type IdKeys =
  | 'categoryIds'
  | 'systemTypeIds'
  | 'fieldIds'
  | 'commissionIds'
  | 'databaseIds'
  | 'serverIds'
  | 'environmentIds'
  | 'responsibleTypeIds'
  | 'systemIds'
  | 'identityProviderIds'
  | 'ensSubjectIds'
  | 'personalDataProcessingIds'
  | 'measureTypeIds'
  | 'ensRequirementIds'
  | 'riskLevelIds'
  | 'riskFieldIds'
  | 'webContextIds'
  | 'webContextFieldIds'
  | 'integrationExternalSystemIds'
  | 'integrationTechnologyIds'
  | 'documentCategoryIds'
  | 'documentSubcategoryIds'
  | 'documentStatusIds'
  | 'documentMimeTypeIds'
  | 'linkCategoryIds';

type PersonKeys = 'responsibleIds' | 'authorizedPersonIds';

export type ReportTextFilterKey = TextKeys;
export type ReportFlagFilterKey = FlagKeys;
export type ReportIdFilterKey = IdKeys;
export type ReportPersonFilterKey = PersonKeys;

/** One control per filter of the back-end; `status` stands for `statusIds`. */
export type ReportFiltersFormControls = { [K in TextKeys]: FormControl<string> } & {
  [K in FlagKeys]: FormControl<boolean | null>;
} & { [K in IdKeys]: FormControl<number[]> } & {
  [K in PersonKeys]: FormControl<ReportRemoteOption[]>;
} & {
  admUnitCodes: FormControl<ReportRemoteOption<string>[]>;
  status: FormControl<ApplicationStatus | null>;
};

export type ReportFiltersFormGroup = FormGroup<ReportFiltersFormControls>;
export type ReportFiltersFormValue = ReturnType<ReportFiltersFormGroup['getRawValue']>;
export type ReportFilterKey = keyof ReportFiltersFormControls;

const TEXT_KEYS: TextKeys[] = [
  'prefix',
  'applicationName',
  'description',
  'responsibleSearch',
  'authorizedSearch',
  'systemSearch',
  'databaseSearch',
  'providerSearch',
  'technologySearch',
  'measureSearch',
  'riskSearch',
  'securityRoleName',
  'securityRoleSystem',
  'securityRoleSearch',
  'webContextUrl',
  'webContextSearch',
  'documentSearch',
  'linkTitle',
  'linkDescription',
  'linkUrl',
];

const FLAG_KEYS: FlagKeys[] = [
  'incomplete',
  'hasDevelopment',
  'hasAccessibility',
  'hasData',
  'hasIntegration',
];

const ID_KEYS: IdKeys[] = [
  'categoryIds',
  'systemTypeIds',
  'fieldIds',
  'commissionIds',
  'databaseIds',
  'serverIds',
  'environmentIds',
  'responsibleTypeIds',
  'systemIds',
  'identityProviderIds',
  'ensSubjectIds',
  'personalDataProcessingIds',
  'measureTypeIds',
  'ensRequirementIds',
  'riskLevelIds',
  'riskFieldIds',
  'webContextIds',
  'webContextFieldIds',
  'integrationExternalSystemIds',
  'integrationTechnologyIds',
  'documentCategoryIds',
  'documentSubcategoryIds',
  'documentStatusIds',
  'documentMimeTypeIds',
  'linkCategoryIds',
];

const PERSON_KEYS: PersonKeys[] = ['responsibleIds', 'authorizedPersonIds'];

const fromKeys = <K extends string, V>(keys: readonly K[], create: () => V) =>
  Object.fromEntries(keys.map((key) => [key, create()])) as Record<K, V>;

/**
 * Filters of the applications report. Nothing filters by default except the status, which starts
 * on the active applications (as the applications list does) and goes back to them on reset.
 */
export function createReportFiltersForm(formBuilder: FormBuilder): ReportFiltersFormGroup {
  const controls: ReportFiltersFormControls = {
    ...fromKeys(TEXT_KEYS, () => formBuilder.nonNullable.control('')),
    ...fromKeys(FLAG_KEYS, () => formBuilder.control<boolean | null>(null)),
    ...fromKeys(ID_KEYS, () => formBuilder.nonNullable.control<number[]>([])),
    ...fromKeys(PERSON_KEYS, () => formBuilder.nonNullable.control<ReportRemoteOption[]>([])),
    admUnitCodes: formBuilder.nonNullable.control<ReportRemoteOption<string>[]>([]),
    status: formBuilder.control<ApplicationStatus | null>(ApplicationStatus.ACTIVE, {
      initialValueIsDefault: true,
    }),
  };
  return formBuilder.group(controls);
}

/** Whether a filter value restricts anything. */
export function isReportFilterApplied(value: unknown): boolean {
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return value !== null && value !== undefined;
}

/** Filters that restrict something; the status counts too when it is set. */
export function countReportFilters(
  value: ReportFiltersFormValue,
  keys: readonly ReportFilterKey[] = Object.keys(value) as ReportFilterKey[],
): number {
  return keys.filter((key) => isReportFilterApplied(value[key])).length;
}

/** The form value as the criteria the back-end takes; the quick search comes from the toolbar. */
export function toReportCriteria(
  value: ReportFiltersFormValue,
  quickSearch = '',
): ApplicationReportCriteria {
  const { status, responsibleIds, authorizedPersonIds, admUnitCodes, ...rest } = value;
  return {
    ...rest,
    // A switch, as in the applications list: on asks for incomplete applications, off for all.
    incomplete: value.incomplete ? true : undefined,
    hasDevelopment: value.hasDevelopment ?? undefined,
    hasAccessibility: value.hasAccessibility ?? undefined,
    hasData: value.hasData ?? undefined,
    hasIntegration: value.hasIntegration ?? undefined,
    quickSearch,
    statusIds: status === null ? [] : [status],
    responsibleIds: responsibleIds.map((option) => option.id),
    authorizedPersonIds: authorizedPersonIds.map((option) => option.id),
    admUnitCodes: admUnitCodes.map((option) => option.id),
  };
}
