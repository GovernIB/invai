import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { NO_USER_PERMISSIONS, UserPermissions } from '@core/auth/user-permissions.model';
import { provideUserPermissions } from '@core/auth/user-permissions.testing';
import { MAINTENANCE_TABS } from '@features/maintenances/maintenances.constants';

import { Sidebar, SidebarVariant } from './sidebar';
import { SidebarService } from './sidebar.service';

describe('Sidebar', () => {
  const isVisible = signal(true);

  const closeDrawer = vi.fn();

  async function render(
    variant: SidebarVariant,
    initialUrl?: string,
    permissions: Partial<UserPermissions> = {},
  ): Promise<ComponentFixture<Sidebar>> {
    await TestBed.configureTestingModule({
      imports: [Sidebar],
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        provideUserPermissions(permissions),
        {
          provide: SidebarService,
          useValue: {
            isCollapsed: signal(false).asReadonly(),
            isDrawerVisible: signal(false).asReadonly(),
            isTablet: signal(false).asReadonly(),
            isVisible: isVisible.asReadonly(),
            closeDrawer,
            toggleCollapsed: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    if (initialUrl) await TestBed.inject(Router).navigateByUrl(initialUrl);

    const fixture = TestBed.createComponent(Sidebar);
    fixture.componentRef.setInput('variant', variant);
    fixture.detectChanges();
    return fixture;
  }

  function maintenancesButton(fixture: ComponentFixture<Sidebar>): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button[aria-controls*="-submenu-"]');
  }

  beforeEach(() => {
    isVisible.set(true);
    closeDrawer.mockClear();
    // PrimeNG TieredMenu listens to a breakpoint media query that jsdom does not implement.
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it('should expose the inline sidebar as a named navigation landmark', async () => {
    const fixture = await render('inline');
    const landmark = fixture.nativeElement.querySelector(
      '#sidebar-navigation-inline',
    ) as HTMLElement;

    expect(landmark.tagName).toBe('NAV');
    expect(landmark.getAttribute('aria-label')).toBe('Navegació lateral');
    expect(landmark.hasAttribute('aria-hidden')).toBe(false);
    expect(fixture.nativeElement.querySelector('aside')).toBeNull();
  });

  it('should name the drawer copy differently because both copies coexist on tablet', async () => {
    const fixture = await render('drawer');
    const landmark = fixture.nativeElement.querySelector(
      '#sidebar-navigation-drawer-content',
    ) as HTMLElement;

    expect(landmark.tagName).toBe('NAV');
    expect(landmark.getAttribute('aria-label')).toBe('Navegació lateral desplegable');
  });

  it('should hide the empty landmark while the sidebar is not visible', async () => {
    isVisible.set(false);
    const fixture = await render('inline');
    const landmark = fixture.nativeElement.querySelector('nav') as HTMLElement;

    expect(landmark.getAttribute('aria-hidden')).toBe('true');
    expect(landmark.querySelector('a, button')).toBeNull();
  });

  it('should open the maintenances below their item, indented, as a disclosure', async () => {
    const fixture = await render('inline');
    const button = maintenancesButton(fixture);

    expect(button.textContent).toContain('Manteniments');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.nativeElement.querySelector('.sidebar-submenu')).toBeNull();

    button.click();
    fixture.detectChanges();

    const submenu = fixture.nativeElement.querySelector(
      `#${button.getAttribute('aria-controls')}`,
    ) as HTMLElement;
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(submenu.tagName).toBe('UL');
    expect(submenu.closest('li')).toBe(button.closest('li'));
    expect(
      Array.from(submenu.querySelectorAll('a.sidebar-submenu-link')).map((link) =>
        link.textContent?.trim(),
      ),
    ).toEqual(MAINTENANCE_TABS.map(({ label }) => label));

    button.click();
    fixture.detectChanges();

    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.nativeElement.querySelector('.sidebar-submenu')).toBeNull();
  });

  it('should list the organizational units among the maintenances for superusers only', async () => {
    const submenuLabels = async (superUser: boolean) => {
      TestBed.resetTestingModule();
      const fixture = await render('inline', undefined, { superUser });
      maintenancesButton(fixture).click();
      fixture.detectChanges();
      return Array.from(
        fixture.nativeElement.querySelectorAll('a.sidebar-submenu-link') as NodeListOf<Element>,
      ).map((link) => link.textContent?.trim());
    };

    expect((await submenuLabels(true))[0]).toBe('Ut. Orgànica');
    const others = await submenuLabels(false);
    expect(others).not.toContain('Ut. Orgànica');
    expect(others[0]).toBe('General');
  });

  it('should open the maintenances on one of their pages and mark that page as current', async () => {
    const responsibles = MAINTENANCE_TABS.find(({ id }) => id === 'maintenance-responsibles')!;
    const fixture = await render('inline', responsibles.routerLink);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(maintenancesButton(fixture).getAttribute('aria-expanded')).toBe('true');
    const current = fixture.nativeElement.querySelector('.sidebar-submenu [aria-current="page"]');
    expect(current?.textContent?.trim()).toBe(responsibles.label);
  });

  it('should keep the drawer open when a submenu toggles and close it on a destination', async () => {
    const fixture = await render('drawer');
    const button = maintenancesButton(fixture);

    button.click();
    fixture.detectChanges();
    expect(closeDrawer).not.toHaveBeenCalled();

    (fixture.nativeElement.querySelector('.sidebar-submenu a') as HTMLAnchorElement).click();
    expect(closeDrawer).toHaveBeenCalledTimes(1);
  });

  it('should no longer list documentation as a top-level destination', async () => {
    const fixture = await render('inline');
    const topLevel = Array.from(
      fixture.nativeElement.querySelectorAll('.sidebar-menu > li > .sidebar-menu-link'),
    ).map((element) => (element as HTMLElement).textContent?.trim());

    expect(topLevel).toEqual(['Aplicacions', 'Informes', 'Manteniments']);
  });

  // The report shows each user only the sections they can read, so every user can open it.
  it('should list the reports for a user without any permission', async () => {
    const fixture = await render('inline', undefined, { ...NO_USER_PERMISSIONS });
    const topLevel = Array.from(
      fixture.nativeElement.querySelectorAll('.sidebar-menu > li > .sidebar-menu-link'),
    ).map((element) => (element as HTMLElement).textContent?.trim());

    expect(topLevel).toEqual(['Aplicacions', 'Informes', 'Manteniments']);
  });
});
