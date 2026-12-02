import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { MAINTENANCE_TABS } from '../../maintenances.constants';
import { MaintenancesShell } from './maintenances-shell';

describe('MaintenancesShell', () => {
  let fixture: ComponentFixture<MaintenancesShell>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaintenancesShell],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(MaintenancesShell);
    fixture.detectChanges();
  });

  it('shows each section tab with the icon of the side menu, named by its label only', () => {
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
});
