import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  IsActiveMatchOptions,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  UrlTree,
} from '@angular/router';
import { MenuItem } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { Tooltip } from 'primeng/tooltip';
import { filter, map } from 'rxjs';
import { MENU_ITEMS, menuItemPermission } from '../../menu-items';
import { OAuthService } from '@core/services/auth.service';
import { SvgMenuCollapsedComponent } from './assets/svg-menu-collapsed.component';
import {
  SIDEBAR_COLLAPSE_CLOSE,
  SIDEBAR_COLLAPSE_OPEN,
  SIDEBAR_DRAWER_NAVIGATION_ARIA_LABEL,
  SIDEBAR_NAVIGATION_ARIA_LABEL,
} from './sidebar.i18n';
import { SidebarService } from './sidebar.service';

export type SidebarVariant = 'inline' | 'drawer';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonModule,
    NgTemplateOutlet,
    RippleModule,
    RouterLink,
    RouterLinkActive,
    SvgMenuCollapsedComponent,
    Tooltip,
  ],
  selector: 'app-sidebar',
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar {
  private readonly _router = inject(Router);
  private readonly _sidebarService = inject(SidebarService);

  readonly variant = input<SidebarVariant>('inline');

  private readonly _permissions = inject(OAuthService).permissions;

  /** The menu without the destinations the user is not allowed to open, submenus included. */
  protected readonly menuItems = computed<MenuItem[]>(() => {
    const permissions = this._permissions();
    const allowed = (item: MenuItem) => {
      const permission = menuItemPermission(item);
      return !permission || permissions[permission];
    };
    return MENU_ITEMS.filter(allowed).map((item) =>
      item.items ? { ...item, items: item.items.filter(allowed) } : item,
    );
  });

  private readonly _currentUrl = toSignal(
    this._router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this._router.url },
  );

  /** Labels of the open submenus; on every navigation, only the submenu of the current page is open. */
  private readonly _expandedLabels = linkedSignal<ReadonlySet<string>>(() => {
    this._currentUrl();
    return new Set(
      this.menuItems()
        .filter((item) => item.items?.length && this.isFragmentActive(item.fragment))
        .map((item) => item.label ?? ''),
    );
  });
  protected readonly isVisible = this._sidebarService.isVisible;
  protected readonly isDrawerVisible = this._sidebarService.isDrawerVisible;
  protected readonly isTablet = this._sidebarService.isTablet;
  protected readonly isDrawerVariant = computed(() => this.variant() === 'drawer');
  protected readonly isCollapsed = computed(
    () => !this.isDrawerVariant() && this._sidebarService.isCollapsed(),
  );
  protected readonly isToggleExpanded = computed(() => {
    if (this.isTablet()) return this.isDrawerVisible();

    return !this.isCollapsed();
  });

  protected readonly sidebarCollapseOpenName = SIDEBAR_COLLAPSE_OPEN;
  protected readonly sidebarCollapseCloseName = SIDEBAR_COLLAPSE_CLOSE;
  protected readonly navigationAriaLabel = SIDEBAR_NAVIGATION_ARIA_LABEL;
  protected readonly landmarkAriaLabel = computed(() =>
    this.isDrawerVariant() ? SIDEBAR_DRAWER_NAVIGATION_ARIA_LABEL : SIDEBAR_NAVIGATION_ARIA_LABEL,
  );

  protected readonly toggleCollapsed = () => this._sidebarService.toggleCollapsed();

  protected readonly asideClass = computed(() => {
    if (!this.isVisible()) return 'shrink-0 w-0 border-r-0 overflow-hidden';

    const width = this.isDrawerVariant() ? 'w-full' : this.isCollapsed() ? 'w-14' : 'w-56';
    const state = this.isCollapsed() ? 'sidebar-collapsed' : 'sidebar-expanded';
    return ['shrink-0', width, state, 'overflow-visible'].join(' ');
  });

  protected isFragmentActive(routePath?: string): boolean {
    if (!routePath) return false;

    const urlTree: UrlTree = this._router.parseUrl(routePath);
    const matchOptions: IsActiveMatchOptions = {
      paths: 'subset',
      queryParams: 'ignored',
      fragment: 'ignored',
      matrixParams: 'ignored',
    };

    return this._router.isActive(urlTree, matchOptions);
  }

  protected onLeafMenuClick(): void {
    if (this.isDrawerVariant()) this._sidebarService.closeDrawer();
  }

  protected isExpanded(menuItem: MenuItem): boolean {
    return this._expandedLabels().has(menuItem.label ?? '');
  }

  protected toggleSubmenu(menuItem: MenuItem): void {
    const label = menuItem.label ?? '';
    this._expandedLabels.update((labels) => {
      const next = new Set(labels);
      if (!next.delete(label)) next.add(label);
      return next;
    });
  }

  protected submenuIdFor(menuItem: MenuItem): string {
    const index = this.menuItems().indexOf(menuItem);
    return `sidebar-${this.variant()}-submenu-${index}`;
  }
}
