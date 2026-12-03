import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SectionContainerComponent } from '@components/section-container/section-container.component';
import { OAuthService } from '@core/services/auth.service';

import { maintenanceTabsFor } from '../../maintenance-tabs.permissions';
import { MAINTENANCES_ROUTES_LABELS } from '../../maintenances.routes.i18n';

@Component({
  selector: 'app-maintenances-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, SectionContainerComponent],
  templateUrl: './maintenances-shell.html',
  styleUrl: './maintenances-shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaintenancesShell {
  protected readonly header = MAINTENANCES_ROUTES_LABELS.BASE;
  protected readonly sectionsAriaLabel = $localize`Seccions de manteniments`;
  private readonly permissions = inject(OAuthService).permissions;
  /** Only the tabs the user can open: the organizational units are for INV_SUPER. */
  protected readonly tabs = computed(() => maintenanceTabsFor(this.permissions()));
}
