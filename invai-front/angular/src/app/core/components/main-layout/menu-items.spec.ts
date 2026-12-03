import { MAINTENANCE_TABS } from '@features/maintenances/maintenances.constants';
import {
  MAINTENANCES_ROUTES_LABELS,
  MAINTENANCES_ROUTES_LOC,
} from '@features/maintenances/maintenances.routes.i18n';
import { SYSTEMS_ROUTES_LABELS } from '@features/systems/systems.routes.i18n';

import { MENU_ITEMS, menuItemPermission } from './menu-items';

describe('MENU_ITEMS', () => {
  it('groups maintenances by their tabs, the organizational units first', () => {
    const maintenanceMenu = MENU_ITEMS.find(
      ({ label }) => label === MAINTENANCES_ROUTES_LABELS.BASE,
    );

    expect(maintenanceMenu?.items).toEqual(
      MAINTENANCE_TABS.map((tab) =>
        expect.objectContaining({
          id: tab.id,
          label: tab.label,
          icon: tab.icon,
          routerLink: tab.routerLink,
        }),
      ),
    );
    expect(maintenanceMenu?.items?.map(({ label }) => label)).toEqual([
      'Ut. Orgànica',
      'General',
      'Responsables',
      'Sistemes i DB',
      'Desenvolupament',
      'Accessibilitat',
      'Seguretat',
      'Integracions',
      'Documentació',
    ]);
    expect(MENU_ITEMS.find(({ label }) => label === SYSTEMS_ROUTES_LABELS.BASE)).toBeUndefined();
  });

  it('opens the organizational units directory from the first maintenance entry, for superusers', () => {
    const maintenanceMenu = MENU_ITEMS.find(
      ({ label }) => label === MAINTENANCES_ROUTES_LABELS.BASE,
    );

    const units = maintenanceMenu!.items![0];
    expect(units).toEqual(
      expect.objectContaining({
        label: 'Ut. Orgànica',
        routerLink: `/${MAINTENANCES_ROUTES_LOC.BASE}/unitats-organiques`,
      }),
    );
    // For superusers only; the other maintenance entries are for everybody.
    expect(menuItemPermission(units)).toBe('superUser');
    expect(maintenanceMenu!.items!.slice(1).map(menuItemPermission)).toEqual(
      maintenanceMenu!.items!.slice(1).map(() => undefined),
    );
  });

  it('leaves documentation and the units to the maintenances instead of top-level entries', () => {
    expect(MENU_ITEMS.map(({ label }) => label)).toEqual([
      'Aplicacions',
      'Informes',
      MAINTENANCES_ROUTES_LABELS.BASE,
    ]);
  });
});
