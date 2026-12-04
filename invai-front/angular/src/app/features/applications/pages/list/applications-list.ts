import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { isStructuredBadRequest } from '@core/models/api-error.model';
import { ActiveFiltersComponent } from '@components/active-filters/active-filters.component';
import { SearchFiltersComponent } from '@components/search-filters/search-filters.component';
import { SectionActionsComponent } from '@components/section-actions/section-actions.component';
import { SectionContainerComponent } from '@components/section-container/section-container.component';
import { AdministrativeUnitSearchState } from '@features/administrative-units/administrative-unit-search.state';
import { ResponsiblePersonOption } from '@features/maintenances/responsibles/responsibles.model';
import { toResponsiblePersonOption } from '@features/maintenances/responsibles/responsibles.utils';
import { ResponsiblePeopleService } from '@features/maintenances/responsibles/services/responsible-people.service';
import { ActiveFilterField } from '@models/active-filter.model';
import { SoftDeleteStatus } from '@models/soft-delete-status.model';
import { ActionParams } from '@models/table.model';
import { SearchComponentBase } from '@shared/classes/search-component-base';
import { fnOptionsFilterFormat } from '@shared/utils/active-filters.utils';
import { TableLazyLoadEvent } from 'primeng/table';
import { Button } from 'primeng/button';
import {
  catchError,
  debounce,
  debounceTime,
  distinctUntilChanged,
  EMPTY,
  finalize,
  map,
  of,
  Subject,
  Subscription,
  switchMap,
  tap,
  timer,
} from 'rxjs';

import { APPLICATION_STATUS_OPTIONS, APPLICATIONS_TABLE_COLUMNS } from '../../applications.constants';
import {
  Application,
  ApplicationFilters,
  ApplicationInfrastructureFilterOptions,
  ApplicationPageParams,
  ApplicationStatus,
  Dir3AuditStatus,
} from '../../applications.model';
import { ApplicationFiltersForm, ApplicationsTable } from '../../components';
import { ApplicationTableAction } from '../../components/applications-table/applications-table';
import { toApplicationPageParams } from '../../forms/application-filters.params';
import { createApplicationFiltersForm } from '../../forms/application-form.factory';
import { ApplicationSelectOptions } from '../../services/application-options.service';
import { ApplicationsService } from '../../services/applications.service';
import { APPLICATION_GENERAL_EDIT_NAVIGATION } from '../detail/application-detail-navigation';
import {
  APPLICATIONS_ADD_ARIA_LABEL,
  APPLICATIONS_DIR3_AUDIT_PROGRESS_LABEL,
  APPLICATIONS_DIR3_AUDIT_RESULT_WITH_FAILURES,
  APPLICATIONS_DIR3_AUDIT_STARTING_LABEL,
  APPLICATIONS_DIR3_AUDIT_STATUS_ERROR,
  APPLICATIONS_DIR3_CHECK_ERROR,
  APPLICATIONS_DIR3_CHECK_LABEL,
  APPLICATIONS_DIR3_CHECK_MISMATCHES,
  APPLICATIONS_DIR3_CHECK_PROGRESS,
  APPLICATIONS_DIR3_CHECK_SUCCESS,
  APPLICATIONS_EXPORT_ARIA_LABEL,
  APPLICATIONS_FILTER_ADMINISTRATIVE_UNIT,
  APPLICATIONS_FILTER_APPLICATION,
  APPLICATIONS_FILTER_CATEGORY,
  APPLICATIONS_FILTER_DATABASE,
  APPLICATIONS_FILTER_ENVIRONMENT,
  APPLICATIONS_FILTER_INCOMPLETE,
  APPLICATIONS_FILTER_INFORMATION_SYSTEM,
  APPLICATIONS_FILTER_PREFIX,
  APPLICATIONS_FILTER_RESPONSIBLE,
  APPLICATIONS_FILTER_RESPONSIBLE_EMPTY,
  APPLICATIONS_FILTER_RESPONSIBLE_LOADING,
  APPLICATIONS_FILTER_SCOPE,
  APPLICATIONS_FILTER_SERVER,
  APPLICATIONS_FILTER_STATUS,
  APPLICATIONS_LOAD_ERROR_DETAIL,
  APPLICATIONS_LOAD_ERROR_SUMMARY,
  APPLICATIONS_QUICK_SEARCH_ARIA_LABEL,
  APPLICATIONS_RESPONSIBLE_SEARCH_ERROR_DETAIL,
  APPLICATIONS_TITLE,
  dir3AuditFailureMessage,
} from './applications-list.i18n';
import {
  APPLICATIONS_LIST_RESOLVE_KEY,
  ApplicationsListResolvedData,
} from './applications-list.resolver';

interface ApplicationSearchRequest {
  params: ApplicationPageParams;
}

const DEFAULT_PAGE_SIZE = 10;
const QUICK_SEARCH_DEBOUNCE_MS = 400;
const RESPONSIBLE_FILTER_DEBOUNCE_MS = 400;
const RESPONSIBLE_FILTER_PAGE_SIZE = 20;

@Component({
  standalone: true,
  selector: 'app-applications-list',
  imports: [
    ActiveFiltersComponent,
    ApplicationsTable,
    ApplicationFiltersForm,
    SearchFiltersComponent,
    SectionActionsComponent,
    SectionContainerComponent,
    Button,
  ],
  templateUrl: './applications-list.html',
  styleUrl: './applications-list.scss',
})
export class ApplicationsList
  extends SearchComponentBase<Application, ApplicationFilters>
  implements OnInit
{
  readonly header = APPLICATIONS_TITLE;
  protected override readonly ALL_TABLE_COLUMNS = APPLICATIONS_TABLE_COLUMNS;
  protected override readonly DEFAULT_HIDDEN_TABLE_COLUMN_KEYS = [
    'commission',
    'status',
  ];
  protected readonly filterLabels = {
    prefix: APPLICATIONS_FILTER_PREFIX,
    application: APPLICATIONS_FILTER_APPLICATION,
    category: APPLICATIONS_FILTER_CATEGORY,
    informationSystem: APPLICATIONS_FILTER_INFORMATION_SYSTEM,
    scope: APPLICATIONS_FILTER_SCOPE,
    administrativeUnit: APPLICATIONS_FILTER_ADMINISTRATIVE_UNIT,

    status: APPLICATIONS_FILTER_STATUS,
    responsible: APPLICATIONS_FILTER_RESPONSIBLE,
    responsibleEmpty: APPLICATIONS_FILTER_RESPONSIBLE_EMPTY,
    responsibleLoading: APPLICATIONS_FILTER_RESPONSIBLE_LOADING,
    database: APPLICATIONS_FILTER_DATABASE,
    server: APPLICATIONS_FILTER_SERVER,
    environment: APPLICATIONS_FILTER_ENVIRONMENT,
    incomplete: APPLICATIONS_FILTER_INCOMPLETE,
  };
  protected readonly quickSearchAriaLabel = APPLICATIONS_QUICK_SEARCH_ARIA_LABEL;
  protected readonly exportAriaLabel = APPLICATIONS_EXPORT_ARIA_LABEL;
  protected readonly addAriaLabel = APPLICATIONS_ADD_ARIA_LABEL;
  protected readonly dir3CheckProgress = APPLICATIONS_DIR3_CHECK_PROGRESS;
  private readonly dir3Audit = signal<Dir3AuditStatus | null>(null);
  private readonly isDir3AuditStarting = signal(false);
  protected readonly isDir3Checking = computed(
    () => this.isDir3AuditStarting() || this.dir3Audit()?.state === 'RUNNING',
  );
  // The progress is shown on the button only; the status region announces the start once.
  protected readonly dir3CheckLabel = computed(() => {
    const audit = this.dir3Audit();
    if (audit?.state !== 'RUNNING') return APPLICATIONS_DIR3_CHECK_LABEL;
    return audit.totalApplications > 0
      ? APPLICATIONS_DIR3_AUDIT_PROGRESS_LABEL(audit.processedApplications, audit.totalApplications)
      : APPLICATIONS_DIR3_AUDIT_STARTING_LABEL;
  });
  private dir3AuditWatch: Subscription | null = null;

  quickSearchTerm = '';
  private readonly isQuickSearchPending = signal(false);
  protected readonly isSearchIndicatorLoading = computed(
    () => this.isLoading() || this.isQuickSearchPending(),
  );
  private readonly hasLoadedResults = signal(false);
  protected readonly isInitialTableLoading = computed(
    () => this.isLoading() && !this.hasLoadedResults(),
  );
  protected readonly tableFirst = signal(0);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly applicationsService = inject(ApplicationsService);
  private readonly responsiblePeopleService = inject(ResponsiblePeopleService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly quickSearchChanges = new Subject<string>();
  private readonly responsibleSearchChanges = new Subject<string>();
  private readonly searchRequests = new Subject<ApplicationSearchRequest>();
  private lastPageParams: ApplicationPageParams = {
    page: 0,
    size: DEFAULT_PAGE_SIZE,
    statusId: ApplicationStatus.ACTIVE,
  };
  private responsibleSearchTerm = '';

  protected override filtersForm = createApplicationFiltersForm(this.fb);
  protected readonly dir3 = new AdministrativeUnitSearchState(this.filtersForm.controls.administrativeUnit);
  protected readonly filterOptions = signal<ApplicationSelectOptions | null>(null);
  protected readonly infrastructureFilterOptions =
    signal<ApplicationInfrastructureFilterOptions | null>(null);
  protected readonly responsibleOptions = signal<ResponsiblePersonOption[]>([]);
  protected readonly isResponsibleSearchLoading = signal(false);
  protected override readonly ACTIVE_FILTER_FIELDS: ActiveFilterField<keyof ApplicationFilters>[] = [
    { key: 'prefix', label: this.filterLabels.prefix },
    { key: 'application', label: this.filterLabels.application },
    {
      key: 'category',
      label: this.filterLabels.category,
      format: fnOptionsFilterFormat(() => this.filterOptions()?.categories),
    },
    {
      key: 'informationSystem',
      label: this.filterLabels.informationSystem,
      format: fnOptionsFilterFormat(() => this.filterOptions()?.informationSystems),
    },
    {
      key: 'scope',
      label: this.filterLabels.scope,
      format: fnOptionsFilterFormat(() => this.filterOptions()?.scopes),
    },
    {
      key: 'administrativeUnit',
      label: this.filterLabels.administrativeUnit,
      format: (code) => {
        const unit = this.dir3.options().find((option) => option.code === code);
        return unit ? `${unit.name} (${unit.code})` : String(code);
      },
    },
    { key: 'responsible', label: this.filterLabels.responsible },
    {
      key: 'server',
      label: this.filterLabels.server,
      format: fnOptionsFilterFormat(() => this.infrastructureFilterOptions()?.servers),
    },
    {
      key: 'database',
      label: this.filterLabels.database,
      format: fnOptionsFilterFormat(() => this.infrastructureFilterOptions()?.databases),
    },
    {
      key: 'environment',
      label: this.filterLabels.environment,
      format: fnOptionsFilterFormat(() => this.infrastructureFilterOptions()?.environments),
    },
    { key: 'incomplete', label: this.filterLabels.incomplete },
    {
      key: 'status',
      label: this.filterLabels.status,
      format: fnOptionsFilterFormat(() => APPLICATION_STATUS_OPTIONS),
    },
  ];

  override ngOnInit(): void {
    this.observeSearchRequests();
    this.observeQuickSearch();
    this.observeResponsibleSearch();
    super.ngOnInit();
  }

  protected override fetchFilteredList(
    filters: ApplicationFilters,
    $event?: TableLazyLoadEvent,
  ): void {
    const params = this.toPageParams(filters, $event);
    this.lastPageParams = params;
    this.searchRequests.next({ params });
  }

  protected checkAllApplicationDir3(): void {
    if (this.isDir3Checking()) return;

    this.isDir3AuditStarting.set(true);
    this.applicationsService
      .startDir3Audit()
      .pipe(
        finalize(() => this.isDir3AuditStarting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (status) => this.followDir3Audit(status),
        error: (error: unknown) => {
          // The server error dialog already shows a structured 400, e.g. an unrenewable session.
          if (isStructuredBadRequest(error)) return;
          this.messageService.add({
            severity: 'error',
            summary: APPLICATIONS_LOAD_ERROR_SUMMARY,
            detail: APPLICATIONS_DIR3_CHECK_ERROR,
          });
        },
      });
  }

  private followDir3Audit(status: Dir3AuditStatus): void {
    this.dir3AuditWatch?.unsubscribe();
    this.dir3AuditWatch = this.applicationsService
      .watchDir3Audit(status)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (current) => {
          const wasRunning = this.dir3Audit()?.state === 'RUNNING';
          this.dir3Audit.set(current);
          if (wasRunning && current.state !== 'RUNNING') this.reportDir3AuditOutcome(current);
        },
        error: () => {
          this.dir3Audit.set(null);
          this.messageService.add({
            severity: 'error',
            summary: APPLICATIONS_LOAD_ERROR_SUMMARY,
            detail: APPLICATIONS_DIR3_AUDIT_STATUS_ERROR,
          });
        },
      });
  }

  private reportDir3AuditOutcome(status: Dir3AuditStatus): void {
    if (status.state === 'COMPLETED') {
      const mismatches = status.mismatchedApplications.length;
      const failed = status.failedApplicationIds.length;
      this.messageService.add({
        severity: mismatches || failed ? 'warn' : 'success',
        summary: APPLICATIONS_DIR3_CHECK_SUCCESS,
        detail: failed
          ? APPLICATIONS_DIR3_AUDIT_RESULT_WITH_FAILURES(mismatches, failed)
          : APPLICATIONS_DIR3_CHECK_MISMATCHES(mismatches),
      });
    } else {
      this.messageService.add({
        severity: 'error',
        summary: APPLICATIONS_LOAD_ERROR_SUMMARY,
        detail: dir3AuditFailureMessage(status.failureReason),
      });
    }
    if (status.processedApplications > 0) {
      this.searchRequests.next({ params: this.lastPageParams });
    }
  }

  protected override initializeResults(): void {
    const resolvedData = this.route.snapshot.data[
      APPLICATIONS_LIST_RESOLVE_KEY
    ] as ApplicationsListResolvedData;

    this.updateSearchState();
    this.filterOptions.set(resolvedData.options);
    this.infrastructureFilterOptions.set(resolvedData.infrastructureOptions);
    this.hasLoadedResults.set(true);

    if (resolvedData.page) {
      this.itemsList.set({
        items: resolvedData.page.content,
        total: resolvedData.page.totalElements,
      });
      return;
    }

    this.itemsList.set({ items: [], total: 0 });
    if (resolvedData.pageLoadFailed) {
      this.messageService.add({
        severity: 'error',
        summary: APPLICATIONS_LOAD_ERROR_SUMMARY,
        detail: APPLICATIONS_LOAD_ERROR_DETAIL,
      });
    }
  }

  protected onQuickSearchChange(value: string): void {
    this.quickSearchTerm = value;
    this.isQuickSearchPending.set(true);
    this.quickSearchChanges.next(value);
  }

  protected override onFilterSearch(): void {
    this.tableFirst.set(0);
    this.applyFiltersAndSearch();
  }

  protected onResponsibleSearch(value: string): void {
    const query = value.trim();
    if (query === this.responsibleSearchTerm) return;

    this.responsibleSearchTerm = query;
    if (!query) {
      this.responsibleOptions.set([]);
      this.isResponsibleSearchLoading.set(false);
    } else {
      this.isResponsibleSearchLoading.set(true);
    }
    this.responsibleSearchChanges.next(query);
  }

  protected onPageChange(event: TableLazyLoadEvent): void {
    this.tableFirst.set(event.first ?? 0);
    this.onSearch(event);
  }

  override reset(): void {
    this.tableFirst.set(0);
    this.responsibleSearchTerm = '';
    this.responsibleOptions.set([]);
    this.isResponsibleSearchLoading.set(false);
    this.responsibleSearchChanges.next('');
    super.reset();
    this.dir3.selectSnapshot(null);
  }

  protected onApplicationAction({ action, params: application }: ActionParams<Application>): void {
    if (action === ApplicationTableAction.Detail) {
      void this.router.navigate([application.id, 'general'], { relativeTo: this.route });
    } else if (
      action === ApplicationTableAction.Edit && application.status !== ApplicationStatus.INACTIVE
    ) {
      void this.router.navigate([application.id, 'general'], {
        relativeTo: this.route,
        info: APPLICATION_GENERAL_EDIT_NAVIGATION,
      });
    }
  }

  protected onNewApplication(): void {
    void this.router.navigate(['new'], { relativeTo: this.route });
  }

  protected override exportExcel(): void {
    this.messageService.add({
      severity: 'info',
      summary: $localize`Informació`,
      detail: $localize`L'exportació encara no està implementada.`,
    });
  }

  private observeQuickSearch(): void {
    this.quickSearchChanges
      .pipe(
        map((value) => value.trim()),
        debounceTime(QUICK_SEARCH_DEBOUNCE_MS),
        tap(() => this.isQuickSearchPending.set(false)),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.tableFirst.set(0);
        this.onSearch();
      });
  }

  private observeSearchRequests(): void {
    this.searchRequests
      .pipe(
        switchMap((request) => {
          this.isLoading.set(true);

          return this.applicationsService.getPage(request.params).pipe(
            catchError(() => {
              this.itemsList.set({ items: [], total: 0 });
              this.messageService.add({
                severity: 'error',
                summary: APPLICATIONS_LOAD_ERROR_SUMMARY,
                detail: APPLICATIONS_LOAD_ERROR_DETAIL,
              });
              return EMPTY;
            }),
            finalize(() => {
              this.isLoading.set(false);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        this.hasLoadedResults.set(true);
        this.itemsList.set({ items: page.content, total: page.totalElements });
      });
  }

  private observeResponsibleSearch(): void {
    this.responsibleSearchChanges
      .pipe(
        debounce((query) => timer(query ? RESPONSIBLE_FILTER_DEBOUNCE_MS : 0)),
        distinctUntilChanged(),
        switchMap((query) => {
          if (!query) return of([] as ResponsiblePersonOption[]);

          this.isResponsibleSearchLoading.set(true);
          return this.responsiblePeopleService
            .getPage({
              page: 0,
              size: RESPONSIBLE_FILTER_PAGE_SIZE,
              sort: ['firstName,asc', 'lastName,asc'],
              statusId: SoftDeleteStatus.ACTIVE,
              search: query,
            })
            .pipe(
              map((page) => page.content.map(toResponsiblePersonOption)),
              catchError(() => {
                this.messageService.add({
                  severity: 'error',
                  summary: APPLICATIONS_LOAD_ERROR_SUMMARY,
                  detail: APPLICATIONS_RESPONSIBLE_SEARCH_ERROR_DETAIL,
                });
                return of([] as ResponsiblePersonOption[]);
              }),
              finalize(() => this.isResponsibleSearchLoading.set(false)),
            );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((options) => this.responsibleOptions.set(options));
  }

  private toPageParams(
    filters: ApplicationFilters,
    event?: TableLazyLoadEvent,
  ): ApplicationPageParams {
    const quickSearch = this.quickSearchTerm.trim();

    return {
      ...toApplicationPageParams(filters, event, DEFAULT_PAGE_SIZE),
      quickSearch: quickSearch || undefined,
    };
  }
}
