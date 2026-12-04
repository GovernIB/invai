import {
  ALL_USER_PERMISSIONS,
  NO_USER_PERMISSIONS,
  UserPermissions,
} from '@core/auth/user-permissions.model';

import { routes } from '../../app.routes';
import { REPORT_COLUMN_DEFINITIONS } from './reports.columns';
import { REPORT_FILTER_GROUPS, ReportFilterGroup } from './reports.filters';
import { ReportSection } from './reports.model';
import {
  canReadReportSection,
  reportColumnDefinitionsFor,
  reportFilterGroupsFor,
} from './reports.permissions';
import { REPORTS_ROUTES_LOC } from './reports.routes.i18n';

const only = (granted: Partial<UserPermissions>): UserPermissions => ({
  ...NO_USER_PERMISSIONS,
  ...granted,
});

const filterKeys = (groups: readonly ReportFilterGroup[], id: ReportSection) =>
  groups.find((group) => group.id === id)?.filters.map(({ key }) => key);

describe('reports permissions', () => {
  it('opens the application and the documentation to every user', () => {
    expect(canReadReportSection(NO_USER_PERMISSIONS, 'application')).toBe(true);
    expect(canReadReportSection(NO_USER_PERMISSIONS, 'documentation')).toBe(true);
  });

  it.each([
    ['responsibles', 'responsibleRead'],
    ['systems', 'systems'],
    ['development', 'development'],
    ['security', 'security'],
    ['accessibility', 'accessibility'],
    ['data', 'data'],
    ['integration', 'integration'],
  ] as const)('opens the %s section only with the %s permission', (section, permission) => {
    expect(canReadReportSection(NO_USER_PERMISSIONS, section)).toBe(false);
    expect(canReadReportSection(only({ [permission]: true }), section)).toBe(true);
    expect(canReadReportSection({ ...ALL_USER_PERMISSIONS, [permission]: false }, section)).toBe(
      false,
    );
  });

  it('offers every column to who can read every section', () => {
    expect(reportColumnDefinitionsFor(ALL_USER_PERMISSIONS)).toEqual(REPORT_COLUMN_DEFINITIONS);
  });

  it('leaves out the columns of the sections the user cannot read', () => {
    const keys = reportColumnDefinitionsFor(only({ development: true })).map(({ key }) => key);

    expect(keys).toContain('code');
    expect(keys).toContain('admUnit');
    expect(keys).toContain('technologies');
    expect(keys).toContain('documents');
    expect(keys).not.toContain('responsibles');
    expect(keys).not.toContain('systems');
    expect(keys).not.toContain('measures');
    expect(keys).not.toContain('accessibilityCompliance');
    expect(keys).not.toContain('dataObservation');
    expect(keys).not.toContain('connections');
  });

  it('offers every filter to who can read every section', () => {
    expect(reportFilterGroupsFor(ALL_USER_PERMISSIONS)).toEqual(REPORT_FILTER_GROUPS);
  });

  it('drops the panels of the tabs the user cannot read', () => {
    const groups = reportFilterGroupsFor(only({ security: true }));

    expect(groups.map(({ id }) => id)).toEqual(['application', 'security', 'documentation']);
  });

  // The back-end files them under the tab whose records they look into.
  it('leaves out the application filters that look into a tab the user cannot read', () => {
    const keys = filterKeys(reportFilterGroupsFor(NO_USER_PERMISSIONS), 'application');

    expect(keys).toContain('prefix');
    expect(keys).toContain('admUnitCodes');
    expect(keys).toContain('status');
    expect(keys).not.toContain('responsibleIds');
    expect(keys).not.toContain('serverIds');
    expect(keys).not.toContain('databaseIds');
    expect(keys).not.toContain('environmentIds');

    const withSystems = filterKeys(reportFilterGroupsFor(only({ systems: true })), 'application');
    expect(withSystems).toEqual(
      expect.arrayContaining(['serverIds', 'databaseIds', 'environmentIds']),
    );
  });

  // The person catalog the people filters search is only for who can edit the responsibles.
  it('offers the people filters only to who can edit the responsibles', () => {
    const reader = reportFilterGroupsFor(only({ responsibleRead: true }));
    expect(filterKeys(reader, 'application')).not.toContain('responsibleIds');
    expect(filterKeys(reader, 'responsibles')).toEqual([
      'responsibleTypeIds',
      'responsibleSearch',
      'authorizedSearch',
    ]);

    const editor = reportFilterGroupsFor(only({ responsibleRead: true, responsibleWrite: true }));
    expect(filterKeys(editor, 'application')).toContain('responsibleIds');
    expect(filterKeys(editor, 'responsibles')).toContain('authorizedPersonIds');
  });

  it('lets every user open the reports route', () => {
    const route = routes.find(({ path }) => path === REPORTS_ROUTES_LOC.BASE);

    expect(route).toBeDefined();
    expect(route?.canActivate).toBeUndefined();
  });
});
