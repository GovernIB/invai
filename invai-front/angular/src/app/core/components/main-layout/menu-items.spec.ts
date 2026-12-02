import { MAINTENANCE_TABS } from '@features/maintenances/maintenances.constants';
import { MAINTENANCES_ROUTES_LABELS } from '@features/maintenances/maintenances.routes.i18n';
import { SYSTEMS_ROUTES_LABELS } from '@features/systems/systems.routes.i18n';

import { MENU_ITEMS } from './menu-items';

describe('MENU_ITEMS', () => {
  it('groups maintenances by the same sections as application detail', () => {
    const maintenanceMenu = MENU_ITEMS.find(
      ({ label }) => label === MAINTENANCES_ROUTES_LABELS.BASE,
    );

    expect(maintenanceMenu?.items).toEqual(
      MAINTENANCE_TABS.map((tab) => ({
        id: tab.id,
        label: tab.label,
        icon: tab.icon,
        routerLink: tab.routerLink,
      })),
    );
    expect(maintenanceMenu?.items?.map(({ label }) => label)).toEqual([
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

  it('opens the organizational units directory from its entry', () => {
    expect(MENU_ITEMS.find(({ label }) => label === 'Ut. Orgànica')?.routerLink).toBe(
      'unitats-organiques',
    );
  });

  it('leaves documentation to the maintenances instead of a top-level entry', () => {
    expect(MENU_ITEMS.map(({ label }) => label)).toEqual([
      'Aplicacions',
      'Ut. Orgànica',
      'Informes',
      MAINTENANCES_ROUTES_LABELS.BASE,
    ]);
  });
});
