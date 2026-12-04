import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { SearchFilterGridDirective } from '@components/search-filters/search-filter-grid.directive';
import { APPLICATION_STATUS_OPTIONS } from '@features/applications/applications.constants';
import { SelectOption } from '@features/applications/applications.model';
import { Accordion, AccordionContent, AccordionHeader, AccordionPanel } from 'primeng/accordion';
import { AutoComplete } from 'primeng/autocomplete';
import { Badge } from 'primeng/badge';
import { FloatLabel } from 'primeng/floatlabel';
import { InputText } from 'primeng/inputtext';
import { MultiSelect } from 'primeng/multiselect';
import { Select } from 'primeng/select';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { map, startWith, switchMap } from 'rxjs';

import {
  countReportFilters,
  ReportFiltersFormGroup,
  ReportFiltersFormValue,
  ReportIdFilterKey,
  ReportPersonFilterKey,
  ReportRemoteOption,
} from '../../forms/report-filters-form.factory';
import {
  REPORT_FILTER_GROUPS,
  ReportFilterGroup,
  ReportFilterGroupId,
  reportFilterGroupKeys,
} from '../../reports.filters';
import {
  REPORTS_GROUP_ACTIVE_FILTERS,
  REPORTS_NO,
  REPORTS_NO_RESULTS,
  REPORTS_SEARCHING,
  REPORTS_YES,
} from '../../reports.i18n';

/** A remote search the owner runs: people of a filter, or administrative units. */
export interface ReportRemoteSearch {
  key: ReportPersonFilterKey | 'admUnitCodes';
  query: string;
}

/**
 * Renders the filters of the report, grouped by the tab of the application they belong to. The
 * application filters are always visible; the filters of the tabs are folded, one panel per tab,
 * and a panel asks for its catalogs the first time it opens. The page owns the form, the options,
 * the searches and which groups and filters the user may use.
 */
@Component({
  selector: 'app-report-filters-form',
  standalone: true,
  imports: [
    Accordion,
    AccordionContent,
    AccordionHeader,
    AccordionPanel,
    AutoComplete,
    Badge,
    FloatLabel,
    InputText,
    MultiSelect,
    NgTemplateOutlet,
    ReactiveFormsModule,
    SearchFilterGridDirective,
    Select,
    ToggleSwitch,
  ],
  templateUrl: './report-filters-form.html',
  styleUrl: './report-filters-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportFiltersForm {
  form = input.required<ReportFiltersFormGroup>();
  /** Which part to render: the application filters, or the panels of the tabs. */
  part = input<'application' | 'tabs'>('application');
  /** The groups of filters to offer, each with only the filters the user may use. */
  groups = input<readonly ReportFilterGroup[]>(REPORT_FILTER_GROUPS);
  options = input<Partial<Record<ReportIdFilterKey, SelectOption<number>[]>>>({});
  loadingOptions = input<ReadonlySet<ReportIdFilterKey>>(new Set());
  remoteSuggestions = input<Partial<Record<ReportRemoteSearch['key'], ReportRemoteOption<string | number>[]>>>({});
  remoteLoading = input<ReportRemoteSearch['key'] | null>(null);

  remoteSearch = output<ReportRemoteSearch>();
  groupOpened = output<ReportFilterGroupId>();

  protected readonly applicationFilters = computed(
    () => this.groups().find(({ id }) => id === 'application')?.filters ?? [],
  );
  protected readonly tabGroups = computed(() =>
    this.groups().filter(({ id }) => id !== 'application'),
  );
  protected readonly statusOptions = APPLICATION_STATUS_OPTIONS;
  protected readonly flagOptions: SelectOption<boolean>[] = [
    { label: REPORTS_YES, value: true },
    { label: REPORTS_NO, value: false },
  ];
  protected readonly searchingLabel = REPORTS_SEARCHING;
  protected readonly noResultsLabel = REPORTS_NO_RESULTS;

  /** The pending value of the form, to count the filters filled in each panel. */
  private readonly formValue = toSignal(
    toObservable(this.form).pipe(
      switchMap((form) =>
        form.valueChanges.pipe(
          startWith(null),
          map(() => form.getRawValue() as ReportFiltersFormValue),
        ),
      ),
    ),
    { initialValue: null },
  );

  protected readonly activeCounts = computed(() => {
    const value = this.formValue();
    const counts: Partial<Record<ReportFilterGroupId, number>> = {};
    if (!value) return counts;
    for (const group of this.groups()) {
      counts[group.id] = countReportFilters(value, reportFilterGroupKeys(group));
    }
    return counts;
  });

  protected fieldId(key: string): string {
    return `reports-filter-${key}`;
  }

  protected labelId(key: string): string {
    return `${this.fieldId(key)}-label`;
  }

  protected optionsOf(key: ReportIdFilterKey): SelectOption<number>[] {
    return this.options()[key] ?? [];
  }

  protected isLoadingOptions(key: ReportIdFilterKey): boolean {
    return this.loadingOptions().has(key);
  }

  protected suggestionsOf(key: ReportRemoteSearch['key']): ReportRemoteOption<string | number>[] {
    return this.remoteSuggestions()[key] ?? [];
  }

  protected activeFilters(group: ReportFilterGroup): number {
    return this.activeCounts()[group.id] ?? 0;
  }

  protected activeFiltersLabel(count: number): string {
    return REPORTS_GROUP_ACTIVE_FILTERS(count);
  }

  protected onRemoteSearch(key: ReportRemoteSearch['key'], query: string): void {
    this.remoteSearch.emit({ key, query });
  }

  protected onPanelsChange(value: unknown): void {
    const opened = Array.isArray(value) ? value : value == null ? [] : [value];
    for (const id of opened) this.groupOpened.emit(id as ReportFilterGroupId);
  }
}
