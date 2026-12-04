import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UserPermissions } from '@core/auth/user-permissions.model';
import { provideUserPermissions } from '@core/auth/user-permissions.testing';

import { MAINTENANCE_TABS } from '../../maintenances.constants';
import { MaintenancesShell } from './maintenances-shell';

describe('MaintenancesShell', () => {
  let fixture: ComponentFixture<MaintenancesShell>;

  async function render(permissions: Partial<UserPermissions> = {}): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [MaintenancesShell],
      providers: [provideRouter([]), provideUserPermissions(permissions)],
    }).compileComponents();

    fixture = TestBed.createComponent(MaintenancesShell);
    fixture.detectChanges();
  }

  const tabLabels = () =>
    [...fixture.nativeElement.querySelectorAll('a.maintenances-tab')].map((tab: Element) =>
      tab.textContent?.trim(),
    );

  it('shows each section tab with the icon of the side menu, named by its label only', async () => {
    await render();
    const nav = fixture.nativeElement.querySelector('nav.maintenances-tabs') as HTMLElement;
    const tabs = [...nav.querySelectorAll<HTMLAnchorElement>('a.maintenances-tab')];

    expect(nav.getAttribute('aria-label')).toBe('Seccions de manteniments');
    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual(
      MAINTENANCE_TABS.map(({ label }) => label),
    );
    tabs.forEach((tab, index) => {
      const icon = tab.querySelector('.maintenances-tab__icon') as HTMLElement;
      for (const name of MAINTENANCE_TABS[index].icon.split(' ')) {
        expect(icon.classList).toContain(name);
      }
      expect(icon.getAttribute('aria-hidden')).toBe('true');
    });
  });

  it('shows the organizational units, first, to superusers only', async () => {
    await render({ superUser: false });
    expect(tabLabels()).toEqual(
      MAINTENANCE_TABS.filter(({ permission }) => !permission).map(({ label }) => label),
    );
    expect(tabLabels()).not.toContain('Ut. Orgànica');

    TestBed.resetTestingModule();
    await render({ superUser: true });
    expect(tabLabels()[0]).toBe('Ut. Orgànica');
  });
});
