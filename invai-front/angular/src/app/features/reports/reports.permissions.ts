import { UserPermission, UserPermissions } from '@core/auth/user-permissions.model';

import { REPORT_COLUMN_DEFINITIONS } from './reports.columns';
import {
  REPORT_FILTER_GROUPS,
  ReportFilterDefinition,
  ReportFilterGroup,
  reportFilterSection,
} from './reports.filters';
import { ReportColumnDefinition, ReportSection } from './reports.model';

/**
 * Permission each section of the report needs: the one of its tab, as `ReportSection` in the
 * back-end, which leaves out the columns of a section the user can't read and refuses with HTTP 403
 * a filter or an exported column of it. The application itself and the documentation, which the
 * back-end filters by category, are open to every user.
 */
const REPORT_SECTION_PERMISSIONS: Partial<Record<ReportSection, UserPermission>> = {
  responsibles: 'responsibleRead',
  systems: 'systems',
  development: 'development',
  security: 'security',
  accessibility: 'accessibility',
  data: 'data',
  integration: 'integration',
};

export function canReadReportSection(
  permissions: UserPermissions,
  section: ReportSection,
): boolean {
  const permission = REPORT_SECTION_PERMISSIONS[section];
  return permission === undefined || permissions[permission];
}

/**
 * Whether the user can use a filter: they must read its section, and a people filter also needs
 * the person catalog it searches, which only who can edit the responsibles may read. Without it
 * the responsibles are still found by the text filters of their panel.
 */
function canUseReportFilter(
  permissions: UserPermissions,
  group: ReportFilterGroup,
  filter: ReportFilterDefinition,
): boolean {
  if (!canReadReportSection(permissions, reportFilterSection(group, filter))) return false;
  return filter.kind !== 'people' || permissions.responsibleWrite;
}

/** The columns of the sections the user can read, in the order of the CSV. */
export function reportColumnDefinitionsFor(
  permissions: UserPermissions,
): readonly ReportColumnDefinition[] {
  return REPORT_COLUMN_DEFINITIONS.filter(({ section }) =>
    canReadReportSection(permissions, section),
  );
}

/** A group with only the filters the user can use. */
export function reportFilterGroupFor(
  permissions: UserPermissions,
  group: ReportFilterGroup,
): ReportFilterGroup {
  return {
    ...group,
    filters: group.filters.filter((filter) => canUseReportFilter(permissions, group, filter)),
  };
}

/** The filter groups the user can use; a group left without filters is not offered. */
export function reportFilterGroupsFor(permissions: UserPermissions): ReportFilterGroup[] {
  return REPORT_FILTER_GROUPS.map((group) => reportFilterGroupFor(permissions, group)).filter(
    ({ filters }) => filters.length > 0,
  );
}
