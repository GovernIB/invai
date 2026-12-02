import { Component, computed, DestroyRef, inject, LOCALE_ID, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ActiveFiltersComponent } from '@components/active-filters/active-filters.component';
import { SearchFiltersComponent } from '@components/search-filters/search-filters.component';
import { SectionActionsComponent } from '@components/section-actions/section-actions.component';
import { SectionContainerComponent } from '@components/section-container/section-container.component';
import { OAuthService } from '@core/services/auth.service';
import { AdministrativeUnitsService } from '@features/administrative-units/services/administrative-units.service';
import { APPLICATIONS_ROUTES_LOC } from '@features/applications/applications.routes.i18n';
import { saveDocumentFile } from '@features/applications/pages/detail/sections/documentation/application-documentation.utils';
import { responsiblePersonFullName } from '@features/maintenances/responsibles/responsibles.utils';
import { ResponsiblePeopleService } from '@features/maintenances/responsibles/services/responsible-people.service';
import { ActionParams, KeyLabel } from '@models/table.model';
import { SoftDeleteStatus } from '@models/soft-delete-status.model';
import { SearchComponentBase } from '@shared/classes/search-component-base';
import { PAGINATOR_ROWS } from '@shared/constants/table.constants';
import { TableLazyLoadEvent } from 'primeng/table';
import {
  catchError,
  debounce,
  debounceTime,
  distinctUntilChanged,
  EMPTY,
  finalize,
  map,
  Observable,
  of,
  Subject,
  switchMap,
  tap,
  timer,
} from 'rxjs';

import { ReportFiltersForm, ReportRemoteSearch } from '../../components/report-filters-form/report-filters-form';
import { ReportsTable, ReportTableAction } from '../../components/reports-table/reports-table';
import {
  countReportFilters,
  createReportFiltersForm,
  ReportFiltersFormValue,
  ReportIdFilterKey,
  ReportRemoteOption,
  toReportCriteria,
} from '../../forms/report-filters-form.factory';
import { REPORT_DEFAULT_COLUMN_KEYS, REPORT_REQUIRED_COLUMN_KEYS } from '../../reports.columns';
import {
  reportActiveFilterFields,
  ReportFilterGroupId,
  reportFilterGroupOptionKeys,
} from '../../reports.filters';
import {
  REPORTS_EXPORT_ARIA_LABEL,
  REPORTS_EXPORT_EMPTY_DETAIL,
  REPORTS_EXPORT_EMPTY_SUMMARY,
  REPORTS_EXPORT_ERROR_DETAIL,
  REPORTS_LOAD_ERROR_DETAIL,
  REPORTS_LOAD_ERROR_SUMMARY,
  REPORTS_NO,
  REPORTS_OPTIONS_ERROR_DETAIL,
  REPORTS_PERSON_SEARCH_ERROR_DETAIL,
  REPORTS_QUICK_SEARCH_ARIA_LABEL,
  REPORTS_TITLE,
  REPORTS_VALIDATION_STATUS_LABELS,
  REPORTS_YES,
} from '../../reports.i18n';
import { ApplicationReportCriteria, ApplicationReportRow, ReportTableRow } from '../../reports.model';
import { reportColumnDefinitionsFor, reportFilterGroupsFor } from '../../reports.permissions';
import { ReportCellTexts, toReportTableColumns, toReportTableRow } from '../../reports.utils';
import { ApplicationReportService } from '../../services/application-report.service';
import { ReportFilterOptions, ReportFilterOptionsService } from '../../services/report-filter-options.service';
import { REPORTS_RESOLVE_KEY, ReportsResolvedData } from './reports.resolver';

interface ReportSearchRequest {
  criteria: ApplicationReportCriteria;
  page: number;
  size: number;
  sort?: string;
}

const QUICK_SEARCH_DEBOUNCE_MS = 400;
const REMOTE_SEARCH_DEBOUNCE_MS = 400;
const REMOTE_SEARCH_PAGE_SIZE = 20;

/**
 * Applications report: every application matching the filters of the application and of its tabs,
 * one row each, with any of the columns of the CSV. The server pages and sorts it, and exports the
 * applied filters with the visible columns. The user only gets the columns and the filters of the
 * sections they can read in the tabs: the back-end refuses the rest.
 */
@Component({
  standalone: true,
  selector: 'app-reports',
  imports: [
    ActiveFiltersComponent,
    ReportFiltersForm,
    ReportsTable,
    SearchFiltersComponent,
    SectionActionsComponent,
    SectionContainerComponent,
  ],
  templateUrl: './reports.html',
})
export class Reports extends SearchComponentBase<ReportTableRow, ReportFiltersFormValue> implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly locale = inject(LOCALE_ID);
  private readonly reportService = inject(ApplicationReportService);
  private readonly optionsService = inject(ReportFilterOptionsService);
  private readonly peopleService = inject(ResponsiblePeopleService);
  private readonly admUnitsService = inject(AdministrativeUnitsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly resolved = this.route.snapshot.data[REPORTS_RESOLVE_KEY] as ReportsResolvedData;
  private readonly permissions = inject(OAuthService).permissions();
  private readonly columnDefinitions = reportColumnDefinitionsFor(this.permissions);
  protected readonly filterGroups = reportFilterGroupsFor(this.permissions);

  protected readonly header = REPORTS_TITLE;
  protected readonly quickSearchAriaLabel = REPORTS_QUICK_SEARCH_ARIA_LABEL;
  protected readonly exportAriaLabel = REPORTS_EXPORT_ARIA_LABEL;

  // The headers come from the back-end; without them the keys stand in, so the page still works.
  protected override readonly ALL_TABLE_COLUMNS: KeyLabel[] = toReportTableColumns(
    this.resolved.columns ?? this.columnDefinitions.map(({ key }) => ({ key, name: key })),
    this.columnDefinitions,
  );
  protected override readonly DEFAULT_TABLE_COLUMNS = this.ALL_TABLE_COLUMNS.filter(({ key }) =>
    REPORT_DEFAULT_COLUMN_KEYS.includes(key),
  );
  protected override readonly REQUIRED_TABLE_COLUMN_KEYS = REPORT_REQUIRED_COLUMN_KEYS;
  protected override filtersForm = createReportFiltersForm(this.fb);

  protected readonly tableFirst = signal(0);
  protected readonly isExporting = signal(false);
  protected readonly filterOptions = signal<ReportFilterOptions>({});
  protected override readonly ACTIVE_FILTER_FIELDS = reportActiveFilterFields(
    (key) => this.filterOptions()[key],
    this.filterGroups,
  );
  protected readonly loadingOptions = signal<ReadonlySet<ReportIdFilterKey>>(new Set());
  protected readonly remoteSuggestions = signal<
    Partial<Record<ReportRemoteSearch['key'], ReportRemoteOption<string | number>[]>>
  >({});
  protected readonly remoteLoading = signal<ReportRemoteSearch['key'] | null>(null);

  quickSearchTerm = '';
  private readonly isQuickSearchPending = signal(false);
  protected readonly isSearchIndicatorLoading = computed(
    () => this.isLoading() || this.isQuickSearchPending(),
  );
  private readonly hasLoadedResults = signal(false);
  protected readonly isInitialTableLoading = computed(
    () => this.isLoading() && !this.hasLoadedResults(),
  );

  private readonly cellTexts: ReportCellTexts = {
    yes: REPORTS_YES,
    no: REPORTS_NO,
    codes: { validationStatus: REPORTS_VALIDATION_STATUS_LABELS },
  };
  private readonly loadedGroups = new Set<ReportFilterGroupId>(['application']);
  private readonly quickSearchChanges = new Subject<string>();
  private readonly remoteSearchChanges = new Subject<ReportRemoteSearch>();
  private readonly searchRequests = new Subject<ReportSearchRequest>();
  private lastSort: string | undefined;

  override ngOnInit(): void {
    this.observeSearchRequests();
    this.observeQuickSearch();
    this.observeRemoteSearch();
    // Filtering is what a report starts with, so the panel opens with the page.
    this.isFiltersCollapsed.set(false);
    super.ngOnInit();
  }

  protected override initializeResults(): void {
    this.updateSearchState();
    this.filterOptions.set(this.resolved.options);
    this.hasLoadedResults.set(true);

    if (this.resolved.page) this.showPage(this.resolved.page.content, this.resolved.page.totalElements);
    if (this.resolved.pageLoadFailed) this.showError(REPORTS_LOAD_ERROR_DETAIL);
    if (this.resolved.optionsLoadFailed) this.showError(REPORTS_OPTIONS_ERROR_DETAIL);
  }

  protected override updateSearchState($event?: TableLazyLoadEvent): ReportFiltersFormValue {
    const filters = super.updateSearchState($event);
    // The base class would count an empty multiple selection as a filter.
    this.selectedFilters.set(countReportFilters(filters));
    return filters;
  }

  protected override parseFormToFilters(): ReportFiltersFormValue {
    return this.filtersForm.getRawValue();
  }

  protected override fetchFilteredList(
    filters: ReportFiltersFormValue,
    event?: TableLazyLoadEvent,
  ): void {
    const first = event?.first ?? 0;
    const size = event?.rows ?? PAGINATOR_ROWS;
    const field = Array.isArray(event?.sortField) ? event.sortField[0] : event?.sortField;
    const direction = event?.sortOrder === -1 ? 'desc' : event?.sortOrder === 1 ? 'asc' : null;
    this.lastSort = field && direction ? `${field},${direction}` : undefined;

    this.searchRequests.next({
      criteria: toReportCriteria(filters, this.quickSearchTerm),
      page: Math.floor(first / size),
      size,
      sort: this.lastSort,
    });
  }

  protected override onFilterSearch(): void {
    this.tableFirst.set(0);
    this.applyFiltersAndSearch();
  }

  protected onPageChange(event: TableLazyLoadEvent): void {
    this.tableFirst.set(event.first ?? 0);
    this.onSearch(event);
  }

  protected onQuickSearchChange(value: string): void {
    this.quickSearchTerm = value;
    this.isQuickSearchPending.set(true);
    this.quickSearchChanges.next(value);
  }

  override reset(): void {
    this.tableFirst.set(0);
    this.remoteSuggestions.set({});
    super.reset();
  }

  protected onGroupOpened(groupId: ReportFilterGroupId): void {
    if (this.loadedGroups.has(groupId)) return;
    const group = this.filterGroups.find(({ id }) => id === groupId);
    const keys = group ? reportFilterGroupOptionKeys(group) : [];
    this.loadedGroups.add(groupId);
    if (!keys.length) return;

    this.loadingOptions.update((loading) => new Set([...loading, ...keys]));
    this.optionsService
      .getOptions(keys)
      .pipe(
        finalize(() =>
          this.loadingOptions.update(
            (loading) => new Set([...loading].filter((key) => !keys.includes(key))),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ options, failed }) => {
        this.filterOptions.update((current) => ({ ...current, ...options }));
        if (failed) this.showError(REPORTS_OPTIONS_ERROR_DETAIL);
      });
  }

  protected onRemoteSearch(search: ReportRemoteSearch): void {
    this.remoteSearchChanges.next({ ...search, query: search.query.trim() });
  }

  protected onRowAction({ action, params: row }: ActionParams<ReportTableRow>): void {
    if (action !== ReportTableAction.View) return;
    void this.router.navigate(['/', APPLICATIONS_ROUTES_LOC.BASE, row.id, 'general']);
  }

  protected override onExport(): void {
    if (this.isExporting()) return;
    if (!this.filterExport || this.itemsList().total === 0) {
      this.messageService.add({
        severity: 'info',
        summary: REPORTS_EXPORT_EMPTY_SUMMARY,
        detail: REPORTS_EXPORT_EMPTY_DETAIL,
      });
      return;
    }
    this.exportExcel();
  }

  /** Exports the applied filters, in the order of the table, with the columns on screen. */
  protected override exportExcel(): void {
    if (!this.filterExport) return;

    this.isExporting.set(true);
    this.reportService
      .export(
        toReportCriteria(this.filterExport, this.quickSearchTerm),
        this.sortedSelectedColumns().map(({ key }) => key),
        this.lastSort,
      )
      .pipe(
        finalize(() => this.isExporting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (file) => saveDocumentFile(file),
        error: () => this.showError(REPORTS_EXPORT_ERROR_DETAIL),
      });
  }

  private observeSearchRequests(): void {
    this.searchRequests
      .pipe(
        switchMap(({ criteria, page, size, sort }) => {
          this.isLoading.set(true);
          return this.reportService.getPage(criteria, { page, size, sort }).pipe(
            catchError(() => {
              this.itemsList.set({ items: [], total: 0 });
              this.showError(REPORTS_LOAD_ERROR_DETAIL);
              return EMPTY;
            }),
            finalize(() => this.isLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        this.hasLoadedResults.set(true);
        this.showPage(page.content, page.totalElements);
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

  private observeRemoteSearch(): void {
    this.remoteSearchChanges
      .pipe(
        debounce(({ query }) => timer(query ? REMOTE_SEARCH_DEBOUNCE_MS : 0)),
        distinctUntilChanged((previous, current) =>
          previous.key === current.key && previous.query === current.query,
        ),
        switchMap(({ key, query }) => {
          if (!query) return of({ key, options: [] as ReportRemoteOption<string | number>[] });

          this.remoteLoading.set(key);
          return this.searchRemote(key, query).pipe(
            map((options) => ({ key, options })),
            catchError(() => {
              this.showError(REPORTS_PERSON_SEARCH_ERROR_DETAIL);
              return of({ key, options: [] as ReportRemoteOption<string | number>[] });
            }),
            finalize(() => this.remoteLoading.set(null)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ key, options }) =>
        this.remoteSuggestions.update((current) => ({ ...current, [key]: options })),
      );
  }

  private searchRemote(
    key: ReportRemoteSearch['key'],
    query: string,
  ): Observable<ReportRemoteOption<string | number>[]> {
    if (key === 'admUnitCodes') {
      return this.admUnitsService
        .getPage({ page: 0, size: REMOTE_SEARCH_PAGE_SIZE, search: query })
        .pipe(
          map((page) =>
            page.content.map((unit) => ({ id: unit.code, label: `${unit.name} (${unit.code})` })),
          ),
        );
    }
    return this.peopleService
      .getPage({
        page: 0,
        size: REMOTE_SEARCH_PAGE_SIZE,
        sort: ['firstName,asc', 'lastName,asc'],
        statusId: SoftDeleteStatus.ACTIVE,
        search: query,
      })
      .pipe(
        map((page) =>
          page.content.map((person) => ({ id: person.id, label: responsiblePersonFullName(person) })),
        ),
      );
  }

  private showPage(rows: ApplicationReportRow[], total: number): void {
    this.itemsList.set({
      items: rows.map((row) =>
        toReportTableRow(row, this.columnDefinitions, this.locale, this.cellTexts),
      ),
      total,
    });
  }

  private showError(detail: string): void {
    this.messageService.add({ severity: 'error', summary: REPORTS_LOAD_ERROR_SUMMARY, detail });
  }
}
