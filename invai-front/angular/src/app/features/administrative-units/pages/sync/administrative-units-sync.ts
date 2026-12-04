import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { BreadcrumbService } from '@core/components/breadcrumbs/breadcrumb.service';
import {
  MAINTENANCES_ROUTES_LABELS,
  MAINTENANCES_ROUTES_LOC,
} from '@features/maintenances/maintenances.routes.i18n';
import { isStructuredBadRequest } from '@core/models/api-error.model';
import { ActiveFiltersComponent } from '@components/active-filters/active-filters.component';
import { SearchFiltersComponent } from '@components/search-filters/search-filters.component';
import { SectionActionsComponent } from '@components/section-actions/section-actions.component';
import { SectionContainerComponent } from '@components/section-container/section-container.component';
import { StatusTagComponent } from '@components/status-tag/status-tag.component';
import { ActiveFilterField } from '@models/active-filter.model';
import { SearchComponentBase } from '@shared/classes/search-component-base';
import { PAGINATOR_ROWS } from '@shared/constants/table.constants';
import { fnOptionsFilterFormat } from '@shared/utils/active-filters.utils';
import { PrimeIcons } from 'primeng/api';
import { Button } from 'primeng/button';
import { TableLazyLoadEvent } from 'primeng/table';
import { catchError, EMPTY, finalize, Subject, switchMap } from 'rxjs';

import {
  ADMINISTRATIVE_UNIT_SYNC_DIFFERENCE_TYPE_OPTIONS,
  ADMINISTRATIVE_UNIT_SYNC_DIFFERENCES_COLUMNS,
  ADMINISTRATIVE_UNIT_SYNC_RESULT_LABELS,
  ADMINISTRATIVE_UNIT_SYNC_TYPE_LABELS,
} from '../../administrative-units-sync.constants';
import { ADMINISTRATIVE_UNITS_LIST_COMMANDS } from '../../administrative-units.constants';
import {
  AdministrativeUnitSync,
  AdministrativeUnitSyncDifference,
  AdministrativeUnitSyncDifferencePageParams,
  AdministrativeUnitSyncResult,
} from '../../administrative-units.model';
import { ADMINISTRATIVE_UNITS_ROUTES_LABELS } from '../../administrative-units.routes.i18n';
import { AdministrativeUnitSyncDifferenceFiltersForm } from '../../components/administrative-unit-sync-difference-filters-form/administrative-unit-sync-difference-filters-form';
import { AdministrativeUnitSyncDifferencesTable } from '../../components/administrative-unit-sync-differences-table/administrative-unit-sync-differences-table';
import {
  AdministrativeUnitSyncDifferenceFilters,
  createAdministrativeUnitSyncDifferenceFiltersForm,
} from '../../forms/administrative-unit-sync-difference-filters-form.factory';
import { AdministrativeUnitsService } from '../../services/administrative-units.service';
import {
  ADMINISTRATIVE_UNITS_SYNC_RESOLVE_KEY,
  AdministrativeUnitsSyncResolvedData,
  loadAdministrativeUnitsSync,
  syncHasChanges,
} from './administrative-units-sync.resolver';
import { ADMINISTRATIVE_UNITS_SYNC_TEXTS } from './administrative-units-sync.i18n';
import {
  ADMINISTRATIVE_UNITS_SYNC_ERROR_MESSAGE,
  administrativeUnitsSyncResultMessage,
} from './administrative-units-sync.messages';

interface DifferencesRequest {
  syncId: number;
  params: AdministrativeUnitSyncDifferencePageParams;
}

/**
 * The page of the synchronization of the units with DIR3CAIB, INV_SUPER only: launches one by hand,
 * shows the last one (manual or scheduled) and pages what it changed. The back-end has no list of
 * past runs, next scheduled run or open incidents, so this shows only the last run and its changes.
 */
@Component({
  selector: 'app-administrative-units-sync-page',
  standalone: true,
  imports: [
    ActiveFiltersComponent,
    AdministrativeUnitSyncDifferenceFiltersForm,
    AdministrativeUnitSyncDifferencesTable,
    Button,
    DatePipe,
    SearchFiltersComponent,
    SectionActionsComponent,
    SectionContainerComponent,
    StatusTagComponent,
  ],
  templateUrl: './administrative-units-sync.html',
  styleUrl: './administrative-units-sync.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdministrativeUnitsSyncPage
  extends SearchComponentBase<
    AdministrativeUnitSyncDifference,
    AdministrativeUnitSyncDifferenceFilters
  >
  implements OnInit, OnDestroy
{
  protected override readonly ALL_TABLE_COLUMNS = ADMINISTRATIVE_UNIT_SYNC_DIFFERENCES_COLUMNS;
  protected override readonly DEFAULT_HIDDEN_TABLE_COLUMN_KEYS: string[] = [];
  protected override filtersForm = createAdministrativeUnitSyncDifferenceFiltersForm(this.fb);

  protected readonly texts = ADMINISTRATIVE_UNITS_SYNC_TEXTS;
  protected readonly icons = PrimeIcons;
  protected readonly filterLabels = { type: ADMINISTRATIVE_UNITS_SYNC_TEXTS.differenceType };
  protected override readonly ACTIVE_FILTER_FIELDS: ActiveFilterField<
    keyof AdministrativeUnitSyncDifferenceFilters
  >[] = [
    {
      key: 'type',
      label: this.filterLabels.type,
      format: fnOptionsFilterFormat(() => ADMINISTRATIVE_UNIT_SYNC_DIFFERENCE_TYPE_OPTIONS),
    },
  ];
  protected readonly okResult = AdministrativeUnitSyncResult.OK;
  protected readonly koResult = AdministrativeUnitSyncResult.KO;
  protected readonly dateTimeFormat = 'dd/MM/yyyy HH:mm:ss';

  protected readonly lastSync = signal<AdministrativeUnitSync | null>(null);
  protected readonly lastLoadFailed = signal(false);
  protected readonly isSynchronizing = signal(false);
  protected readonly showsDifferences = computed(() => syncHasChanges(this.lastSync()));
  // A value the back-end adds later (another result or launcher) is shown as it comes.
  protected readonly resultLabel = computed(() => {
    const result = this.lastSync()?.result;
    return result ? (ADMINISTRATIVE_UNIT_SYNC_RESULT_LABELS[result] ?? result) : '';
  });
  protected readonly typeLabel = computed(() => {
    const type = this.lastSync()?.type;
    return type ? (ADMINISTRATIVE_UNIT_SYNC_TYPE_LABELS[type] ?? type) : '';
  });
  protected readonly tableFirst = signal(0);
  private readonly hasLoadedResults = signal(false);
  protected readonly isInitialTableLoading = computed(
    () => this.isLoading() && !this.hasLoadedResults(),
  );

  private readonly route = inject(ActivatedRoute);
  private readonly breadcrumbService = inject(BreadcrumbService);
  private readonly administrativeUnitsService = inject(AdministrativeUnitsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly differencesRequests = new Subject<DifferencesRequest>();

  override ngOnInit(): void {
    this.breadcrumbService.setCustomBreadcrumbs([
      { label: MAINTENANCES_ROUTES_LABELS.BASE, routerLink: ['/', MAINTENANCES_ROUTES_LOC.BASE] },
      {
        label: ADMINISTRATIVE_UNITS_ROUTES_LABELS.BASE,
        routerLink: [...ADMINISTRATIVE_UNITS_LIST_COMMANDS],
      },
      { label: ADMINISTRATIVE_UNITS_ROUTES_LABELS.SYNC },
    ]);
    this.observeDifferencesRequests();
    super.ngOnInit();
  }

  ngOnDestroy(): void {
    this.breadcrumbService.clear();
  }

  protected synchronize(): void {
    if (this.isSynchronizing()) return;

    this.isSynchronizing.set(true);
    this.administrativeUnitsService
      .synchronize()
      .pipe(
        finalize(() => this.isSynchronizing.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (sync) => this.showFinishedSync(sync),
        error: (error: unknown) => {
          // The server error dialog already shows a structured 400: a run in progress, DIR3CAIB not
          // answering or the changes not applied. A failed run is registered, so show it.
          if (!isStructuredBadRequest(error)) {
            this.messageService.add(ADMINISTRATIVE_UNITS_SYNC_ERROR_MESSAGE);
          }
          this.reloadLastSync();
        },
      });
  }

  protected override fetchFilteredList(
    filters: AdministrativeUnitSyncDifferenceFilters,
    event?: TableLazyLoadEvent,
  ): void {
    const sync = this.lastSync();
    if (!syncHasChanges(sync)) return;
    this.differencesRequests.next({ syncId: sync.id, params: toPageParams(filters, event) });
  }

  /** The last run and its first page of changes come resolved with the page. */
  protected override initializeResults(): void {
    this.updateSearchState();
    this.applyData(
      this.route.snapshot.data[
        ADMINISTRATIVE_UNITS_SYNC_RESOLVE_KEY
      ] as AdministrativeUnitsSyncResolvedData,
    );
  }

  protected override onFilterSearch(): void {
    this.tableFirst.set(0);
    this.applyFiltersAndSearch();
  }

  protected onPageChange(event: TableLazyLoadEvent): void {
    this.tableFirst.set(event.first ?? 0);
    this.onSearch(event);
  }

  override reset(): void {
    this.tableFirst.set(0);
    super.reset();
  }

  private showFinishedSync(sync: AdministrativeUnitSync): void {
    this.restartDifferences();
    this.lastSync.set(sync);
    this.lastLoadFailed.set(false);
    this.itemsList.set({ items: [], total: 0 });
    if (syncHasChanges(sync)) {
      // A new run: its first page is a genuine initial load, with no rows of its own to keep.
      this.hasLoadedResults.set(false);
      this.applyFiltersAndSearch();
    }

    const message = administrativeUnitsSyncResultMessage(sync);
    if (message) this.messageService.add(message);
  }

  private reloadLastSync(): void {
    loadAdministrativeUnitsSync(this.administrativeUnitsService)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((data) => {
        this.restartDifferences();
        this.applyData(data);
      });
  }

  /** Another run is now the last one: its changes start again on every kind and the first page. */
  private restartDifferences(): void {
    this.tableFirst.set(0);
    this.filtersForm.reset();
    this.updateSearchState();
  }

  private applyData(data: AdministrativeUnitsSyncResolvedData): void {
    this.lastSync.set(data.last);
    this.lastLoadFailed.set(data.lastLoadFailed);
    this.hasLoadedResults.set(true);
    this.itemsList.set(
      data.differences
        ? { items: data.differences.content, total: data.differences.totalElements }
        : { items: [], total: 0 },
    );
    if (data.differencesLoadFailed) this.notifyDifferencesLoadError();
  }

  private observeDifferencesRequests(): void {
    this.differencesRequests
      .pipe(
        switchMap(({ syncId, params }) => {
          this.isLoading.set(true);
          return this.administrativeUnitsService.getSyncDifferences(syncId, params).pipe(
            catchError(() => {
              this.itemsList.set({ items: [], total: 0 });
              this.notifyDifferencesLoadError();
              return EMPTY;
            }),
            finalize(() => {
              this.isLoading.set(false);
              this.hasLoadedResults.set(true);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        this.itemsList.set({ items: page.content, total: page.totalElements });
      });
  }

  private notifyDifferencesLoadError(): void {
    this.messageService.add({
      severity: 'error',
      summary: this.texts.errorSummary,
      detail: this.texts.differencesLoadError,
    });
  }
}

function toPageParams(
  filters: AdministrativeUnitSyncDifferenceFilters,
  event?: TableLazyLoadEvent,
): AdministrativeUnitSyncDifferencePageParams {
  const first = event?.first ?? 0;
  const size = event?.rows ?? PAGINATOR_ROWS;
  const sortField = Array.isArray(event?.sortField) ? event.sortField[0] : event?.sortField;
  const direction = event?.sortOrder === -1 ? 'desc' : event?.sortOrder === 1 ? 'asc' : null;

  return {
    page: Math.floor(first / size),
    size,
    sort: sortField && direction ? `${sortField},${direction}` : undefined,
    type: filters.type ?? undefined,
  };
}
