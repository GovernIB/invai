import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { ActiveFiltersComponent } from '@components/active-filters/active-filters.component';
import { SearchFiltersComponent } from '@components/search-filters/search-filters.component';
import { SectionActionsComponent } from '@components/section-actions/section-actions.component';
import {
  APPLICATION_STATUS_OPTIONS,
  APPLICATIONS_TABLE_COLUMNS,
} from '@features/applications/applications.constants';
import {
  Application,
  ApplicationFilters,
  ApplicationInfrastructureFilterOptions,
  ApplicationPageParams,
  ApplicationStatus,
} from '@features/applications/applications.model';
import { APPLICATIONS_ROUTES_LOC } from '@features/applications/applications.routes.i18n';
import { ApplicationFiltersForm, ApplicationsTable } from '@features/applications/components';
import { ApplicationTableAction } from '@features/applications/components/applications-table/applications-table';
import { toApplicationPageParams } from '@features/applications/forms/application-filters.params';
import { createApplicationFiltersForm } from '@features/applications/forms/application-form.factory';
import { APPLICATION_GENERAL_EDIT_NAVIGATION } from '@features/applications/pages/detail/application-detail-navigation';
import {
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
  APPLICATIONS_RESPONSIBLE_SEARCH_ERROR_DETAIL,
} from '@features/applications/pages/list/applications-list.i18n';
import { ApplicationSelectOptions } from '@features/applications/services/application-options.service';
import { ApplicationsService } from '@features/applications/services/applications.service';
import { ResponsiblePersonOption } from '@features/maintenances/responsibles/responsibles.model';
import { toResponsiblePersonOption } from '@features/maintenances/responsibles/responsibles.utils';
import { ResponsiblePeopleService } from '@features/maintenances/responsibles/services/responsible-people.service';
import { ActiveFilterField } from '@models/active-filter.model';
import { SpringPage } from '@models/page.model';
import { SoftDeleteStatus } from '@models/soft-delete-status.model';
import { ActionParams } from '@models/table.model';
import { SearchComponentBase } from '@shared/classes/search-component-base';
import { PAGINATOR_ROWS } from '@shared/constants/table.constants';
import { fnOptionsFilterFormat } from '@shared/utils/active-filters.utils';
import { TableLazyLoadEvent } from 'primeng/table';
import {
  catchError,
  debounce,
  distinctUntilChanged,
  EMPTY,
  finalize,
  map,
  of,
  Subject,
  switchMap,
  timer,
} from 'rxjs';

const RESPONSIBLE_FILTER_DEBOUNCE_MS = 400;
const RESPONSIBLE_FILTER_PAGE_SIZE = 20;

/**
 * The applications assigned to one administrative unit, searched, paged and opened as in the list
 * of applications. The unit is fixed, so the filters leave out the administrative unit.
 */
@Component({
  selector: 'app-administrative-unit-applications',
  standalone: true,
  imports: [
    ActiveFiltersComponent,
    ApplicationFiltersForm,
    ApplicationsTable,
    SearchFiltersComponent,
    SectionActionsComponent,
  ],
  templateUrl: './administrative-unit-applications.html',
  styles: `
    :host {
      display: block;
    }

    .administrative-unit-applications {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      min-width: 0;
    }

    .administrative-unit-applications__header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem 1rem;
    }

    h2 {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 600;
      color: var(--p-text-color);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdministrativeUnitApplications
  extends SearchComponentBase<Application, ApplicationFilters>
  implements OnInit
{
  title = input.required<string>();
  unitCode = input.required<string>();
  initialPage = input<SpringPage<Application> | null>(null);
  initialLoadFailed = input(false);
  options = input<ApplicationSelectOptions | null>(null);
  infrastructureOptions = input<ApplicationInfrastructureFilterOptions | null>(null);

  protected override readonly ALL_TABLE_COLUMNS = APPLICATIONS_TABLE_COLUMNS;
  protected override readonly DEFAULT_HIDDEN_TABLE_COLUMN_KEYS = ['commission', 'status'];
  protected override filtersForm = createApplicationFiltersForm(this.fb);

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
  // As in the list of applications, without the administrative unit: it is the one of the page.
  protected override readonly ACTIVE_FILTER_FIELDS: ActiveFilterField<keyof ApplicationFilters>[] =
    [
      { key: 'prefix', label: this.filterLabels.prefix },
      { key: 'application', label: this.filterLabels.application },
      {
        key: 'category',
        label: this.filterLabels.category,
        format: fnOptionsFilterFormat(() => this.options()?.categories),
      },
      {
        key: 'informationSystem',
        label: this.filterLabels.informationSystem,
        format: fnOptionsFilterFormat(() => this.options()?.informationSystems),
      },
      {
        key: 'scope',
        label: this.filterLabels.scope,
        format: fnOptionsFilterFormat(() => this.options()?.scopes),
      },
      { key: 'responsible', label: this.filterLabels.responsible },
      {
        key: 'server',
        label: this.filterLabels.server,
        format: fnOptionsFilterFormat(() => this.infrastructureOptions()?.servers),
      },
      {
        key: 'database',
        label: this.filterLabels.database,
        format: fnOptionsFilterFormat(() => this.infrastructureOptions()?.databases),
      },
      {
        key: 'environment',
        label: this.filterLabels.environment,
        format: fnOptionsFilterFormat(() => this.infrastructureOptions()?.environments),
      },
      { key: 'incomplete', label: this.filterLabels.incomplete },
      {
        key: 'status',
        label: this.filterLabels.status,
        format: fnOptionsFilterFormat(() => APPLICATION_STATUS_OPTIONS),
      },
    ];
  protected readonly tableFirst = signal(0);
  private readonly hasLoadedResults = signal(false);
  protected readonly isInitialTableLoading = computed(
    () => this.isLoading() && !this.hasLoadedResults(),
  );
  protected readonly responsibleOptions = signal<ResponsiblePersonOption[]>([]);
  protected readonly isResponsibleSearchLoading = signal(false);

  private readonly router = inject(Router);
  private readonly applicationsService = inject(ApplicationsService);
  private readonly responsiblePeopleService = inject(ResponsiblePeopleService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly searchRequests = new Subject<ApplicationPageParams>();
  private readonly responsibleSearchChanges = new Subject<string>();
  private responsibleSearchTerm = '';

  override ngOnInit(): void {
    this.observeSearchRequests();
    this.observeResponsibleSearch();
    super.ngOnInit();
  }

  protected override fetchFilteredList(
    filters: ApplicationFilters,
    event?: TableLazyLoadEvent,
  ): void {
    this.searchRequests.next(toApplicationPageParams(filters, event, PAGINATOR_ROWS));
  }

  /** The first page comes resolved with the page, for the default filters (active applications). */
  protected override initializeResults(): void {
    this.updateSearchState();
    this.hasLoadedResults.set(true);
    const page = this.initialPage();
    this.itemsList.set(
      page ? { items: page.content, total: page.totalElements } : { items: [], total: 0 },
    );
    if (this.initialLoadFailed()) this.notifyLoadError();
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
    this.responsibleSearchTerm = '';
    this.responsibleOptions.set([]);
    this.isResponsibleSearchLoading.set(false);
    this.responsibleSearchChanges.next('');
    super.reset();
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

  protected onApplicationAction({ action, params: application }: ActionParams<Application>): void {
    const detail = ['/', APPLICATIONS_ROUTES_LOC.BASE, application.id, 'general'];
    if (action === ApplicationTableAction.Detail) {
      void this.router.navigate(detail);
    } else if (
      action === ApplicationTableAction.Edit &&
      application.status !== ApplicationStatus.INACTIVE
    ) {
      void this.router.navigate(detail, { info: APPLICATION_GENERAL_EDIT_NAVIGATION });
    }
  }

  private observeSearchRequests(): void {
    this.searchRequests
      .pipe(
        switchMap((params) => {
          this.isLoading.set(true);
          return this.applicationsService.getAdministrativeUnitPage(this.unitCode(), params).pipe(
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

  private notifyLoadError(): void {
    this.messageService.add({
      severity: 'error',
      summary: APPLICATIONS_LOAD_ERROR_SUMMARY,
      detail: APPLICATIONS_LOAD_ERROR_DETAIL,
    });
  }
}
