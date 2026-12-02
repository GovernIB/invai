import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ActiveFiltersComponent } from '@components/active-filters/active-filters.component';
import { ExpandAllButtonComponent } from '@components/expand-all-button/expand-all-button.component';
import { isStructuredBadRequest } from '@core/models/api-error.model';
import { OAuthService } from '@core/services/auth.service';
import { ActiveFilterField } from '@models/active-filter.model';
import { ActionParams, PaginatedList } from '@models/table.model';
import { SearchFiltersComponent } from '@components/search-filters/search-filters.component';
import { SectionActionsComponent } from '@components/section-actions/section-actions.component';
import { SectionContainerComponent } from '@components/section-container/section-container.component';
import { SearchComponentBase } from '@shared/classes/search-component-base';
import { PAGINATOR_ROWS } from '@shared/constants/table.constants';
import { fnOptionsFilterFormat } from '@shared/utils/active-filters.utils';
import { TableLazyLoadEvent } from 'primeng/table';
import { catchError, EMPTY, finalize, map, Observable, Subject, switchMap } from 'rxjs';

import {
  ADMINISTRATIVE_UNIT_STATE_OPTIONS,
  ADMINISTRATIVE_UNITS_LIST_MIN_LEVEL,
  ADMINISTRATIVE_UNITS_TABLE_COLUMNS,
} from '../../administrative-units.constants';
import {
  AdministrativeUnit,
  AdministrativeUnitFilterParams,
  AdministrativeUnitPageParams,
  AdministrativeUnitTreeNode,
} from '../../administrative-units.model';
import { flattenAdministrativeUnitTree } from '../../administrative-units.tree';
import { ADMINISTRATIVE_UNITS_ROUTES_LOC } from '../../administrative-units.routes.i18n';
import { AdministrativeUnitFiltersForm } from '../../components/administrative-unit-filters-form/administrative-unit-filters-form';
import { AdministrativeUnitsSyncSummary } from '../../components/administrative-units-sync-summary/administrative-units-sync-summary';
import {
  AdministrativeUnitsTable,
  AdministrativeUnitTableAction,
} from '../../components/administrative-units-table/administrative-units-table';
import {
  AdministrativeUnitFilters,
  createAdministrativeUnitFiltersForm,
} from '../../forms/administrative-unit-filters-form.factory';
import { AdministrativeUnitsService } from '../../services/administrative-units.service';
import {
  ADMINISTRATIVE_UNITS_LIST_RESOLVE_KEY,
  AdministrativeUnitsListResolvedData,
} from './administrative-units-list.resolver';
import {
  ADMINISTRATIVE_UNITS_COLLAPSE_ALL,
  ADMINISTRATIVE_UNITS_EXPAND_ALL,
  ADMINISTRATIVE_UNITS_FILTER_SEARCH,
  ADMINISTRATIVE_UNITS_FILTER_STATUS,
  ADMINISTRATIVE_UNITS_LOAD_ERROR_DETAIL,
  ADMINISTRATIVE_UNITS_LOAD_ERROR_SUMMARY,
  ADMINISTRATIVE_UNITS_TITLE,
} from './administrative-units-list.i18n';
import {
  ADMINISTRATIVE_UNITS_SYNC_ERROR_MESSAGE,
  administrativeUnitsSyncResultMessage,
} from '../sync/administrative-units-sync.messages';

@Component({
  selector: 'app-administrative-units-list',
  standalone: true,
  imports: [
    ActiveFiltersComponent,
    AdministrativeUnitFiltersForm,
    AdministrativeUnitsSyncSummary,
    AdministrativeUnitsTable,
    ExpandAllButtonComponent,
    SearchFiltersComponent,
    SectionActionsComponent,
    SectionContainerComponent,
  ],
  templateUrl: './administrative-units-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdministrativeUnitsList
  extends SearchComponentBase<AdministrativeUnit, AdministrativeUnitFilters>
  implements OnInit
{
  readonly header = ADMINISTRATIVE_UNITS_TITLE;
  protected readonly expandAllLabel = ADMINISTRATIVE_UNITS_EXPAND_ALL;
  protected readonly collapseAllLabel = ADMINISTRATIVE_UNITS_COLLAPSE_ALL;
  protected override readonly ALL_TABLE_COLUMNS = ADMINISTRATIVE_UNITS_TABLE_COLUMNS;
  protected override readonly REQUIRED_TABLE_COLUMN_KEYS = ['code'];
  protected override readonly DEFAULT_HIDDEN_TABLE_COLUMN_KEYS = ['status', 'level', 'parentCode'];
  protected override filtersForm = createAdministrativeUnitFiltersForm(this.fb);

  protected readonly filterLabels = {
    search: ADMINISTRATIVE_UNITS_FILTER_SEARCH,
    status: ADMINISTRATIVE_UNITS_FILTER_STATUS,
  };
  protected override readonly ACTIVE_FILTER_FIELDS: ActiveFilterField<
    keyof AdministrativeUnitFilters
  >[] = [
    { key: 'search', label: this.filterLabels.search },
    {
      key: 'status',
      label: this.filterLabels.status,
      format: fnOptionsFilterFormat(() => ADMINISTRATIVE_UNIT_STATE_OPTIONS),
    },
  ];
  /** Rows per page chosen in the paginator, kept when searching again from the filters. */
  protected readonly pageSize = signal(PAGINATOR_ROWS);
  protected readonly tableFirst = signal(0);
  private readonly hasLoadedResults = signal(false);
  protected readonly isInitialTableLoading = computed(
    () => this.isLoading() && !this.hasLoadedResults(),
  );

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly administrativeUnitsService = inject(AdministrativeUnitsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly searchRequests = new Subject<UnitsRequest>();
  private readonly authService = inject(OAuthService);
  // The detail of a unit is INV_SUPER only in the back-end; the list is for every role.
  protected readonly canConsultUnits = computed(() => this.authService.permissions().superUser);
  /**
   * INV_SUPER gets the whole tree at once (GET adm-unit/tree is theirs only), with no paginator;
   * the other roles page the units and see the tree of each page.
   */
  protected readonly isWholeTree = computed(() => this.authService.permissions().superUser);
  /** A text search is applied: the whole tree then opens every unit, so the matches are in sight. */
  protected readonly hasAppliedSearch = signal(false);
  // So is the synchronization with DIR3CAIB, which has a page of its own.
  protected readonly canSynchronizeUnits = computed(() => this.authService.permissions().superUser);
  /** The last synchronization, resolved only for INV_SUPER. */
  protected readonly syncSummary = signal<AdministrativeUnitsListResolvedData['sync']>(null);
  protected readonly isSynchronizing = signal(false);

  override ngOnInit(): void {
    this.observeSearchRequests();
    super.ngOnInit();
  }

  protected override fetchFilteredList(
    filters: AdministrativeUnitFilters,
    event?: TableLazyLoadEvent,
  ): void {
    this.hasAppliedSearch.set(!!filters.search?.trim());
    this.searchRequests.next(
      this.isWholeTree()
        ? { tree: toFilterParams(filters) }
        : { page: toPageParams(filters, this.pageSize(), event) },
    );
  }

  protected override initializeResults(): void {
    const resolvedData = this.route.snapshot.data[
      ADMINISTRATIVE_UNITS_LIST_RESOLVE_KEY
    ] as AdministrativeUnitsListResolvedData;

    this.updateSearchState();
    this.hasLoadedResults.set(true);
    this.syncSummary.set(resolvedData.sync);
    this.itemsList.set(
      resolvedData.tree
        ? toTreeList(resolvedData.tree)
        : resolvedData.page
          ? { items: resolvedData.page.content, total: resolvedData.page.totalElements }
          : { items: [], total: 0 },
    );
    if (resolvedData.unitsLoadFailed) this.notifyLoadError();
  }

  protected override onFilterSearch(): void {
    this.tableFirst.set(0);
    this.applyFiltersAndSearch();
  }

  /**
   * Taking the state out lists every state, as clearing its select does: null, not the empty text
   * a coded state would get, so the state column shows too.
   */
  protected override onRemoveFilter(key: string): void {
    if (key !== 'status') {
      super.onRemoveFilter(key);
      return;
    }
    this.filtersForm.controls.status.setValue(null);
    this.filtersForm.controls.status.markAsDirty();
    this.onFilterSearch();
  }

  protected onPageChange(event: TableLazyLoadEvent): void {
    if (event.rows) this.pageSize.set(event.rows);
    this.tableFirst.set(event.first ?? 0);
    this.onSearch(event);
  }

  protected onUnitAction({ action, params: unit }: ActionParams<AdministrativeUnit>): void {
    if (action === AdministrativeUnitTableAction.View && this.canConsultUnits()) {
      void this.router.navigate([unit.code], { relativeTo: this.route });
    }
  }

  /**
   * Runs a synchronization from the list while the button spins, and then opens its page, where the
   * run shows with its result and changes. Leaving the list cancels the wait, not the run (the
   * back-end carries on), so it never opens the page from elsewhere.
   */
  protected synchronize(): void {
    if (this.isSynchronizing() || !this.canSynchronizeUnits()) return;

    this.isSynchronizing.set(true);
    this.administrativeUnitsService
      .synchronize()
      .pipe(
        finalize(() => this.isSynchronizing.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (sync) => {
          const message = administrativeUnitsSyncResultMessage(sync);
          if (message) this.messageService.add(message);
          this.openSync();
        },
        error: (error: unknown) => {
          // The server error dialog shows a structured 400; the failed run is on the sync page.
          if (!isStructuredBadRequest(error)) {
            this.messageService.add(ADMINISTRATIVE_UNITS_SYNC_ERROR_MESSAGE);
          }
          this.openSync();
        },
      });
  }

  private openSync(): void {
    void this.router.navigate([ADMINISTRATIVE_UNITS_ROUTES_LOC.SYNC], { relativeTo: this.route });
  }

  override reset(): void {
    this.pageSize.set(PAGINATOR_ROWS);
    this.tableFirst.set(0);
    super.reset();
  }

  private observeSearchRequests(): void {
    this.searchRequests
      .pipe(
        switchMap((request) => {
          this.isLoading.set(true);
          return this.loadUnits(request).pipe(
            catchError(() => {
              this.itemsList.set({ items: [], total: 0 });
              this.notifyLoadError();
              return EMPTY;
            }),
            finalize(() => this.isLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((units) => {
        this.hasLoadedResults.set(true);
        this.itemsList.set(units);
      });
  }

  private loadUnits(request: UnitsRequest): Observable<PaginatedList<AdministrativeUnit>> {
    return 'tree' in request
      ? this.administrativeUnitsService.getTree(request.tree).pipe(map(toTreeList))
      : this.administrativeUnitsService
          .getPage(request.page)
          .pipe(map((page) => ({ items: page.content, total: page.totalElements })));
  }

  private notifyLoadError(): void {
    this.messageService.add({
      severity: 'error',
      summary: ADMINISTRATIVE_UNITS_LOAD_ERROR_SUMMARY,
      detail: ADMINISTRATIVE_UNITS_LOAD_ERROR_DETAIL,
    });
  }
}

/** A page of units for the paged list, or the whole tree for INV_SUPER. */
type UnitsRequest =
  { page: AdministrativeUnitPageParams } | { tree: AdministrativeUnitFilterParams };

function toFilterParams(filters: AdministrativeUnitFilters): AdministrativeUnitFilterParams {
  return {
    search: filters.search || undefined,
    state: filters.status ?? undefined,
    minLevel: ADMINISTRATIVE_UNITS_LIST_MIN_LEVEL,
  };
}

function toPageParams(
  filters: AdministrativeUnitFilters,
  pageSize: number,
  event?: TableLazyLoadEvent,
): AdministrativeUnitPageParams {
  const first = event?.first ?? 0;
  const size = event?.rows ?? pageSize;
  const sortField = Array.isArray(event?.sortField) ? event.sortField[0] : event?.sortField;
  const direction = event?.sortOrder === -1 ? 'desc' : event?.sortOrder === 1 ? 'asc' : null;

  return {
    page: Math.floor(first / size),
    size,
    sort: sortField && direction ? `${sortField},${direction}` : undefined,
    ...toFilterParams(filters),
  };
}

/** The units of the whole tree, in reading order, as the table takes them. */
function toTreeList(tree: AdministrativeUnitTreeNode[]): PaginatedList<AdministrativeUnit> {
  const items = flattenAdministrativeUnitTree(tree);
  return { items, total: items.length };
}
