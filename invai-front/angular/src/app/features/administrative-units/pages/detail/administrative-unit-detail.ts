import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  OnDestroy,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { NgTemplateOutlet } from '@angular/common';
import { BreadcrumbService } from '@core/components/breadcrumbs/breadcrumb.service';
import {
  MAINTENANCES_ROUTES_LABELS,
  MAINTENANCES_ROUTES_LOC,
} from '@features/maintenances/maintenances.routes.i18n';
import { SectionContainerComponent } from '@components/section-container/section-container.component';
import { StatusTagComponent } from '@components/status-tag/status-tag.component';
import { PrimeIcons } from 'primeng/api';
import { Button } from 'primeng/button';
import { map } from 'rxjs';

import {
  ADMINISTRATIVE_UNITS_DEPARTMENT_LEVEL,
  ADMINISTRATIVE_UNITS_LIST_COMMANDS,
} from '../../administrative-units.constants';
import {
  AdministrativeUnit,
  AdministrativeUnitDetail,
  AdministrativeUnitStateCode,
} from '../../administrative-units.model';
import { ADMINISTRATIVE_UNITS_ROUTES_LABELS } from '../../administrative-units.routes.i18n';
import { AdministrativeUnitApplications } from '../../components/administrative-unit-applications/administrative-unit-applications';
import { ADMINISTRATIVE_UNITS_TABLE_VERSION_LABEL } from '../../components/administrative-units-table/administrative-units-table.i18n';
import {
  ADMINISTRATIVE_UNIT_DETAIL_RESOLVE_KEY,
  AdministrativeUnitDetailResolvedData,
} from './administrative-unit-detail.resolver';
import { ADMINISTRATIVE_UNIT_DETAIL_TEXTS } from './administrative-unit-detail.i18n';

/** The unit itself when it is a department or above it; otherwise its department ancestor. */
export function departmentOf(unit: AdministrativeUnitDetail): AdministrativeUnit | null {
  if (unit.level != null && unit.level <= ADMINISTRATIVE_UNITS_DEPARTMENT_LEVEL) return unit;
  return (
    unit.ancestors.find((ancestor) => ancestor.level === ADMINISTRATIVE_UNITS_DEPARTMENT_LEVEL) ??
    null
  );
}

@Component({
  selector: 'app-administrative-unit-detail',
  standalone: true,
  imports: [
    AdministrativeUnitApplications,
    Button,
    NgTemplateOutlet,
    SectionContainerComponent,
    StatusTagComponent,
  ],
  templateUrl: './administrative-unit-detail.html',
  styleUrl: './administrative-unit-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdministrativeUnitDetailPage implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly breadcrumbService = inject(BreadcrumbService);

  protected readonly resolved = toSignal(
    this.route.data.pipe(
      map(
        (data) =>
          data[ADMINISTRATIVE_UNIT_DETAIL_RESOLVE_KEY] as AdministrativeUnitDetailResolvedData,
      ),
    ),
    { requireSync: true },
  );
  protected readonly unit = computed(() => this.resolved().unit);
  protected readonly title = computed(
    () => this.unit()?.name?.trim() || ADMINISTRATIVE_UNIT_DETAIL_TEXTS.fallbackTitle,
  );
  protected readonly department = computed(() => {
    const unit = this.unit();
    return unit ? departmentOf(unit) : null;
  });
  protected readonly parent = computed(() => this.unit()?.ancestors.at(-1) ?? null);

  protected readonly texts = ADMINISTRATIVE_UNIT_DETAIL_TEXTS;
  protected readonly icons = PrimeIcons;
  protected readonly validState = AdministrativeUnitStateCode.VALID;
  protected readonly versionLabel = ADMINISTRATIVE_UNITS_TABLE_VERSION_LABEL;

  constructor() {
    effect(() => {
      const { code, unit } = this.resolved();
      const label = unit?.version != null ? `${unit.code} v${unit.version}` : code;
      untracked(() =>
        this.breadcrumbService.setCustomBreadcrumbs([
          {
            label: MAINTENANCES_ROUTES_LABELS.BASE,
            routerLink: ['/', MAINTENANCES_ROUTES_LOC.BASE],
          },
          {
            label: ADMINISTRATIVE_UNITS_ROUTES_LABELS.BASE,
            routerLink: [...ADMINISTRATIVE_UNITS_LIST_COMMANDS],
          },
          { label },
        ]),
      );
    });
  }

  ngOnDestroy(): void {
    this.breadcrumbService.clear();
  }

  protected openTree(): void {
    void this.router.navigate([...ADMINISTRATIVE_UNITS_LIST_COMMANDS]);
  }
}
