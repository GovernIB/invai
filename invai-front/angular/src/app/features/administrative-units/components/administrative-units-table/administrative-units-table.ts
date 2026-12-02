import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { StatusTagComponent } from '@components/status-tag/status-tag.component';
import { TableComponentBase } from '@shared/classes/table-component-base';
import { PAGINATOR_ROWS } from '@shared/constants/table.constants';
import {
  areAllKeysExpanded,
  toggleAllExpandedKeys,
  toggleExpandedKey,
} from '@shared/utils/expanded-keys.utils';
import { MenuItem, PrimeIcons } from 'primeng/api';
import { Button } from 'primeng/button';
import { Menu } from 'primeng/menu';
import { Skeleton } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';

import { ADMINISTRATIVE_UNITS_ROWS_PER_PAGE_OPTIONS } from '../../administrative-units.constants';
import { AdministrativeUnit, AdministrativeUnitStateCode } from '../../administrative-units.model';
import {
  allExpandedAdministrativeUnits,
  buildAdministrativeUnitForest,
  defaultExpandedAdministrativeUnits,
  visibleAdministrativeUnitRows,
} from '../../administrative-units.tree';
import {
  ADMINISTRATIVE_UNITS_TABLE_ACTIONS_LABEL,
  ADMINISTRATIVE_UNITS_TABLE_CHILDREN_LABEL,
  ADMINISTRATIVE_UNITS_TABLE_LEVEL_LABEL,
  ADMINISTRATIVE_UNITS_TABLE_VERSION_LABEL,
  ADMINISTRATIVE_UNITS_TABLE_VIEW_LABEL,
} from './administrative-units-table.i18n';

export enum AdministrativeUnitTableAction {
  View = 1,
}

/**
 * Organizational units arranged as a tree of the loaded units: each unit hangs from its superior unit
 * when that one is loaded too, and a disclosure button folds its children. The loaded units are a
 * page, with the paginator and the sortable columns, or the whole tree of the back-end (`paged` off),
 * which has neither: it comes complete and sorted by name. Consultable rows (single click, Enter or
 * the actions menu) only when the owner says the user can open a unit's detail; otherwise a
 * read-only display with no hover state or action column.
 */
@Component({
  selector: 'app-administrative-units-table',
  standalone: true,
  imports: [Button, Menu, StatusTagComponent, Skeleton, TableModule],
  templateUrl: './administrative-units-table.html',
  styleUrls: [
    '../../../../shared/styles/development-maintenance-table.scss',
    './administrative-units-table.scss',
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdministrativeUnitsTable extends TableComponentBase<AdministrativeUnit> {
  first = input(0);
  isInitialLoading = input(false);
  /** Rows per page, one of the paginator options, kept by the owner across searches. */
  rows = input(PAGINATOR_ROWS);
  /** Whether the user can open a unit's detail (INV_SUPER in the back-end). */
  consultable = input(false);
  /** The units are a page of the server; off when they are its whole tree, with no paginator. */
  paged = input(true);
  /** Every unit with children starts expanded, as after a search; otherwise only the top ones. */
  expandAll = input(false);

  private readonly selectedRow = signal<AdministrativeUnit | null>(null);
  protected readonly selectedCode = computed(() => this.selectedRow()?.code);
  protected readonly menuVisible = signal(false);
  protected readonly AdministrativeUnitTableAction = AdministrativeUnitTableAction;
  protected readonly actionsLabel = ADMINISTRATIVE_UNITS_TABLE_ACTIONS_LABEL;
  protected readonly rowActions: MenuItem[] = [
    {
      label: ADMINISTRATIVE_UNITS_TABLE_VIEW_LABEL,
      icon: PrimeIcons.EYE,
      command: () => {
        const row = this.selectedRow();
        if (row) this.onSelectedAction(AdministrativeUnitTableAction.View, row);
      },
    },
  ];

  protected readonly rowsPerPageOptions = ADMINISTRATIVE_UNITS_ROWS_PER_PAGE_OPTIONS;
  private readonly forest = computed(() => buildAdministrativeUnitForest(this.value()));
  // Every new set of units starts again from its roots expanded, or all of it after a search.
  private readonly expandedCodes = linkedSignal<ReadonlySet<string>>(() =>
    this.expandAll()
      ? allExpandedAdministrativeUnits(this.forest())
      : defaultExpandedAdministrativeUnits(this.forest()),
  );
  protected readonly treeRows = computed(() =>
    visibleAdministrativeUnitRows(this.forest(), this.expandedCodes()),
  );
  /** Codes of the loaded units that have children: what the toolbar unfolds and folds at once. */
  private readonly expandableCodes = computed(() => new Set(this.forest().children.keys()));
  /** Whether any loaded unit has children, so there is something to unfold. */
  readonly hasExpandableUnits = computed(() => this.expandableCodes().size > 0);
  /** Whether every loaded unit with children is unfolded. */
  readonly allExpanded = computed(() =>
    areAllKeysExpanded(this.expandedCodes(), this.expandableCodes()),
  );
  protected readonly PrimeIcons = PrimeIcons;
  protected readonly TREE_INDENT_REM = 1.25;
  protected readonly validState = AdministrativeUnitStateCode.VALID;
  protected readonly skeletonRows = Array.from({ length: this.PAGINATOR_ROWS });
  protected readonly isRefreshing = computed(() => this.isLoading() && !this.isInitialLoading());
  protected readonly versionLabel = ADMINISTRATIVE_UNITS_TABLE_VERSION_LABEL;
  protected readonly levelLabel = ADMINISTRATIVE_UNITS_TABLE_LEVEL_LABEL;
  protected readonly childrenLabel = ADMINISTRATIVE_UNITS_TABLE_CHILDREN_LABEL;

  protected openActionsMenu(event: Event, unit: AdministrativeUnit, menu: Menu): void {
    this.selectedRow.set(unit);
    menu.toggle(event);
  }

  protected toggle(code: string): void {
    this.expandedCodes.update((expanded) => toggleExpandedKey(expanded, code));
  }

  /**
   * For the toolbar: unfolds every loaded unit with children, unless they all already are; then
   * folds them all, so only the top units are left.
   */
  toggleAll(): void {
    this.expandedCodes.update((expanded) =>
      toggleAllExpandedKeys(expanded, this.expandableCodes()),
    );
  }
}
