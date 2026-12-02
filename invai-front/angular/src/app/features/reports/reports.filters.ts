import { APPLICATION_STATUS_OPTIONS } from '@features/applications/applications.constants';
import { ActiveFilterField, ActiveFilterFormat } from '@models/active-filter.model';
import { fnOptionsFilterFormat, fnYesNoFilterFormat } from '@shared/utils/active-filters.utils';

import {
  ReportFilterKey,
  ReportFlagFilterKey,
  ReportIdFilterKey,
  ReportPersonFilterKey,
  ReportTextFilterKey,
} from './forms/report-filters-form.factory';
import { REPORTS_FILTER_LABELS, REPORTS_GROUP_TITLES, REPORTS_NO, REPORTS_YES } from './reports.i18n';
import { ReportSection } from './reports.model';

/**
 * Width of a filter on the 12-column grid of the application filters: compact 2, short 3,
 * standard 4, wide 5, half 6, full 12 (standard when unset). The panels of the tabs only honour
 * `full`.
 */
export type ReportFilterSize = 'compact' | 'short' | 'standard' | 'wide' | 'half' | 'full';

/**
 * How a filter is chosen: free text, catalog options, yes/no, a switch that only filters when on,
 * the status, people or DIR3 units.
 */
export type ReportFilterDefinition = (
  | { kind: 'text'; key: ReportTextFilterKey; label: string }
  | { kind: 'options'; key: ReportIdFilterKey; label: string }
  | { kind: 'flag'; key: ReportFlagFilterKey; label: string }
  | { kind: 'toggle'; key: ReportFlagFilterKey; label: string }
  | { kind: 'status'; key: 'status'; label: string }
  | { kind: 'people'; key: ReportPersonFilterKey; label: string }
  | { kind: 'admUnits'; key: 'admUnitCodes'; label: string }
) & {
  size?: ReportFilterSize;
  /**
   * Section the filter belongs to when it is not the one of its group: some application filters
   * look into the records of a tab, and only who can read that tab can use them.
   */
  section?: ReportSection;
};

/** A group of filters is the application itself or one of its tabs: a section of the report. */
export type ReportFilterGroupId = ReportSection;

/** The filters of one tab of the application. */
export interface ReportFilterGroup {
  id: ReportFilterGroupId;
  title: string;
  filters: readonly ReportFilterDefinition[];
}

const labels = REPORTS_FILTER_LABELS;

const text = (key: ReportTextFilterKey, size?: ReportFilterSize): ReportFilterDefinition => ({
  kind: 'text',
  key,
  label: labels[key],
  size,
});
const options = (key: ReportIdFilterKey, size?: ReportFilterSize): ReportFilterDefinition => ({
  kind: 'options',
  key,
  label: labels[key],
  size,
});
const flag = (key: ReportFlagFilterKey): ReportFilterDefinition => ({
  kind: 'flag',
  key,
  label: labels[key],
});
const toggle = (key: ReportFlagFilterKey): ReportFilterDefinition => ({
  kind: 'toggle',
  key,
  label: labels[key],
  // Room for the label, its alert icon and the switch on one line, level with the inputs.
  size: 'short',
});
const people = (key: ReportPersonFilterKey): ReportFilterDefinition => ({
  kind: 'people',
  key,
  label: labels[key],
});
const fromTab = (
  section: ReportSection,
  filter: ReportFilterDefinition,
): ReportFilterDefinition => ({ ...filter, section });

/**
 * The filters of the application itself, always visible. With every section readable each row of
 * the 12-column grid is full: prefix, name, description and the incomplete-data switch; three
 * classification catalogs; the organisation; and the infrastructure with the status, which closes
 * every filter panel. The responsible and the infrastructure look into tabs (see `section`).
 */
export const REPORT_APPLICATION_FILTER_GROUP: ReportFilterGroup = {
  id: 'application',
  title: REPORTS_GROUP_TITLES.application,
  filters: [
    text('prefix', 'compact'),
    text('applicationName', 'short'),
    text('description'),
    // The switch closes the first row, so Estat can close the last one as in every panel.
    toggle('incomplete'),
    options('categoryIds'),
    options('systemTypeIds'),
    options('fieldIds'),
    options('commissionIds'),
    { kind: 'admUnits', key: 'admUnitCodes', label: labels.admUnitCodes },
    fromTab('responsibles', people('responsibleIds')),
    fromTab('systems', options('serverIds')),
    fromTab('systems', options('databaseIds')),
    fromTab('systems', options('environmentIds', 'compact')),
    { kind: 'status', key: 'status', label: labels.status, size: 'compact' },
  ],
};

/** The filters of each tab of the application, folded under "Més filtres", one panel per tab. */
export const REPORT_TAB_FILTER_GROUPS: readonly ReportFilterGroup[] = [
  {
    id: 'responsibles',
    title: REPORTS_GROUP_TITLES.responsibles,
    filters: [
      options('responsibleTypeIds'),
      text('responsibleSearch'),
      people('authorizedPersonIds'),
      text('authorizedSearch'),
    ],
  },
  {
    id: 'systems',
    title: REPORTS_GROUP_TITLES.systems,
    filters: [options('systemIds'), text('systemSearch'), text('databaseSearch')],
  },
  {
    id: 'development',
    title: REPORTS_GROUP_TITLES.development,
    filters: [flag('hasDevelopment'), text('providerSearch'), text('technologySearch')],
  },
  {
    id: 'security',
    title: REPORTS_GROUP_TITLES.security,
    filters: [
      options('identityProviderIds'),
      options('ensSubjectIds'),
      options('personalDataProcessingIds'),
      options('measureTypeIds'),
      options('ensRequirementIds'),
      text('measureSearch'),
      options('riskLevelIds'),
      options('riskFieldIds'),
      text('riskSearch'),
      text('securityRoleName'),
      text('securityRoleSystem'),
      text('securityRoleSearch'),
      options('webContextIds'),
      options('webContextFieldIds'),
      text('webContextUrl'),
      text('webContextSearch'),
    ],
  },
  {
    id: 'accessibility',
    title: REPORTS_GROUP_TITLES.accessibility,
    filters: [flag('hasAccessibility')],
  },
  {
    id: 'data',
    title: REPORTS_GROUP_TITLES.data,
    filters: [flag('hasData')],
  },
  {
    id: 'integration',
    title: REPORTS_GROUP_TITLES.integration,
    filters: [
      flag('hasIntegration'),
      options('integrationExternalSystemIds'),
      options('integrationTechnologyIds'),
    ],
  },
  {
    id: 'documentation',
    title: REPORTS_GROUP_TITLES.documentation,
    filters: [
      text('documentSearch'),
      options('documentCategoryIds'),
      options('documentSubcategoryIds'),
      options('documentStatusIds'),
      options('documentMimeTypeIds'),
      text('linkTitle'),
      text('linkDescription', 'full'),
      options('linkCategoryIds'),
      text('linkUrl'),
    ],
  },
];

export const REPORT_FILTER_GROUPS: readonly ReportFilterGroup[] = [
  REPORT_APPLICATION_FILTER_GROUP,
  ...REPORT_TAB_FILTER_GROUPS,
];

/** The section a filter belongs to: its own, or else the one of its group. */
export function reportFilterSection(
  group: ReportFilterGroup,
  filter: ReportFilterDefinition,
): ReportSection {
  return filter.section ?? group.id;
}

/** The keys of the filters of a group, to count the ones applied in it. */
export function reportFilterGroupKeys(group: ReportFilterGroup): ReportFilterKey[] {
  return group.filters.map((filter) => filter.key);
}

/** The catalog filters of a group, whose options are loaded when the group is first shown. */
export function reportFilterGroupOptionKeys(group: ReportFilterGroup): ReportIdFilterKey[] {
  return group.filters.flatMap((filter) => (filter.kind === 'options' ? [filter.key] : []));
}

/** The catalog options of a filter, as far as they are loaded. */
export type ReportFilterOptionsOf = (
  key: ReportIdFilterKey,
) => readonly { label: string; value: number }[] | undefined;

function activeFilterFormat(
  filter: ReportFilterDefinition,
  optionsOf: ReportFilterOptionsOf,
): ActiveFilterFormat | undefined {
  switch (filter.kind) {
    case 'options':
      return fnOptionsFilterFormat(() => optionsOf(filter.key));
    case 'flag':
      return fnYesNoFilterFormat(REPORTS_YES, REPORTS_NO);
    case 'status':
      return fnOptionsFilterFormat(() => APPLICATION_STATUS_OPTIONS);
    default:
      // Texts as typed; people and administrative units by the label they were chosen with; a
      // switch only by its label while it is on, as in the applications list.
      return undefined;
  }
}

/** Every filter of the given groups as a chip over the table, in the order of the panels. */
export function reportActiveFilterFields(
  optionsOf: ReportFilterOptionsOf,
  groups: readonly ReportFilterGroup[] = REPORT_FILTER_GROUPS,
): ActiveFilterField<ReportFilterKey>[] {
  return groups.flatMap((group) => group.filters).map((filter) => ({
    key: filter.key,
    label: filter.label,
    format: activeFilterFormat(filter, optionsOf),
  }));
}
