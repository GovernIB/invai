import { UserPermissions } from '@core/auth/user-permissions.model';

import { MAINTENANCE_TABS, MaintenanceTab } from './maintenances.constants';

/** A tab without a permission is for every user; the others need theirs. */
export function canOpenMaintenanceTab(permissions: UserPermissions, tab: MaintenanceTab): boolean {
  return !tab.permission || permissions[tab.permission];
}

/** The maintenance tabs the user can open, in their order; General is always among them. */
export function maintenanceTabsFor(permissions: UserPermissions): MaintenanceTab[] {
  return MAINTENANCE_TABS.filter((tab) => canOpenMaintenanceTab(permissions, tab));
}
