import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { searchFilterDesktopRows } from '@components/search-filters/search-filter-grid.testing';
import { AutoComplete } from 'primeng/autocomplete';

import {
  createReportFiltersForm,
  ReportFiltersFormGroup,
  toReportCriteria,
} from '../../forms/report-filters-form.factory';
import { ALL_USER_PERMISSIONS } from '@core/auth/user-permissions.model';

import {
  REPORT_APPLICATION_FILTER_GROUP,
  REPORT_TAB_FILTER_GROUPS,
  ReportFilterGroup,
} from '../../reports.filters';
import { REPORTS_FILTER_LABELS, REPORTS_GROUP_TITLES } from '../../reports.i18n';
import { reportFilterGroupsFor } from '../../reports.permissions';
import { ReportFiltersForm } from './report-filters-form';

describe('ReportFiltersForm', () => {
  let fixture: ComponentFixture<ReportFiltersForm>;
  let form: ReportFiltersFormGroup;

  async function render(
    part: 'application' | 'tabs',
    groups?: readonly ReportFilterGroup[],
  ): Promise<void> {
    await TestBed.configureTestingModule({ imports: [ReportFiltersForm] }).compileComponents();
    form = createReportFiltersForm(TestBed.inject(FormBuilder));
    fixture = TestBed.createComponent(ReportFiltersForm);
    fixture.componentRef.setInput('form', form);
    fixture.componentRef.setInput('part', part);
    fixture.componentRef.setInput('options', { categoryIds: [{ value: 1, label: 'Gestió' }] });
    if (groups) fixture.componentRef.setInput('groups', groups);
    fixture.detectChanges();
  }

  const accordionHeaders = () =>
    Array.from(
      fixture.nativeElement.querySelectorAll('p-accordion-header') as NodeListOf<HTMLElement>,
    ).map((header) => header.textContent?.trim());

  const labels = () =>
    Array.from(fixture.nativeElement.querySelectorAll('label') as NodeListOf<HTMLLabelElement>);

  it('renders every application filter with a label tied to its control', async () => {
    await render('application');

    expect(labels().map((label) => label.textContent?.trim())).toEqual(
      REPORT_APPLICATION_FILTER_GROUP.filters.map(({ label }) => label),
    );
    for (const label of labels()) {
      expect(label.htmlFor).toMatch(/^reports-filter-/);
      expect(label.id).toBe(`${label.htmlFor}-label`);
    }
    expect(fixture.nativeElement.querySelector('#reports-filter-prefix')).not.toBeNull();
  });

  it('fills every row of the 12-column grid with the application filters', async () => {
    await render('application');
    const grid = fixture.nativeElement.querySelector('.report-filter-grid') as HTMLElement;

    expect(grid.classList).toContain('invai-search-filter-grid--semantic');
    expect(searchFilterDesktopRows(grid)).toEqual([
      [2, 3, 4, 3],
      [4, 4, 4],
      [4, 4, 4],
      [4, 4, 2, 2],
    ]);
    // The switch closes the first row and Estat the last one, as in every filter panel.
    expect(grid.children[3].querySelector('#reports-filter-incomplete')).not.toBeNull();
    expect(grid.lastElementChild?.querySelector('#reports-filter-status')).not.toBeNull();
  });

  it('filters incomplete applications with a switch that is null while off', async () => {
    await render('application');
    const input = fixture.nativeElement.querySelector(
      '#reports-filter-incomplete',
    ) as HTMLInputElement;

    expect(input.getAttribute('aria-labelledby')).toBe('reports-filter-incomplete-label');
    expect(form.controls.incomplete.value).toBeNull();

    input.click();
    fixture.detectChanges();
    expect(form.controls.incomplete.value).toBe(true);

    input.click();
    fixture.detectChanges();
    expect(form.controls.incomplete.value).toBeNull();
  });

  it('writes a text filter into the form', async () => {
    await render('application');
    const input = fixture.nativeElement.querySelector('#reports-filter-prefix') as HTMLInputElement;

    input.value = 'INV';
    input.dispatchEvent(new Event('input'));

    expect(form.controls.prefix.value).toBe('INV');
  });

  // The chosen option, not only its code or id: the chips show its label. PrimeNG puts option.value
  // in the form when there is one, so a remote option must not have a `value` (see e2e reports).
  it('keeps the option chosen in a remote autocomplete, so it filters and its chip has a name', async () => {
    await render('application');
    const unit = { id: 'A04027006', label: 'Direcció General (A04027006)' };
    const person = { id: 11, label: 'Ada Lovelace' };
    fixture.componentRef.setInput('remoteSuggestions', {
      admUnitCodes: [unit],
      responsibleIds: [person],
    });
    fixture.detectChanges();

    const autocomplete = (inputId: string) =>
      fixture.debugElement
        .queryAll(By.directive(AutoComplete))
        .map((element) => element.componentInstance as AutoComplete)
        .find((component) => component.inputId === inputId) as AutoComplete;
    // What a click on a suggestion runs.
    autocomplete('reports-filter-admUnitCodes').onOptionSelect(new Event('click'), unit);
    autocomplete('reports-filter-responsibleIds').onOptionSelect(new Event('click'), person);

    expect(form.controls.admUnitCodes.value).toEqual([unit]);
    expect(form.controls.responsibleIds.value).toEqual([person]);
    const criteria = toReportCriteria(form.getRawValue());
    expect(criteria.admUnitCodes).toEqual(['A04027006']);
    expect(criteria.responsibleIds).toEqual([11]);
  });

  it('folds the filters of each tab in its own panel', async () => {
    await render('tabs');

    expect(accordionHeaders()).toEqual(REPORT_TAB_FILTER_GROUPS.map(({ title }) => title));
  });

  describe('for a user who cannot read every tab', () => {
    // Development only: no responsibles, systems, security, accessibility, data nor integration.
    const groups = reportFilterGroupsFor({
      ...ALL_USER_PERMISSIONS,
      responsibleRead: false,
      responsibleWrite: false,
      systems: false,
      security: false,
      accessibility: false,
      data: false,
      integration: false,
    });

    it('leaves out the application filters of those tabs', async () => {
      await render('application', groups);
      const shown = labels().map((label) => label.textContent?.trim());

      expect(shown).toContain(REPORTS_FILTER_LABELS.prefix);
      expect(shown).toContain(REPORTS_FILTER_LABELS.admUnitCodes);
      expect(shown).toContain(REPORTS_FILTER_LABELS.status);
      for (const key of ['responsibleIds', 'serverIds', 'databaseIds', 'environmentIds'] as const) {
        expect(shown).not.toContain(REPORTS_FILTER_LABELS[key]);
        expect(fixture.nativeElement.querySelector(`#reports-filter-${key}`)).toBeNull();
      }
    });

    it('offers only the panels of the tabs they can read', async () => {
      await render('tabs', groups);

      expect(accordionHeaders()).toEqual([
        REPORTS_GROUP_TITLES.development,
        REPORTS_GROUP_TITLES.documentation,
      ]);
    });
  });

  it('counts the filters filled in a panel', async () => {
    await render('tabs');
    form.patchValue({ riskSearch: 'alt', riskLevelIds: [2] });
    fixture.detectChanges();

    const security = Array.from(
      fixture.nativeElement.querySelectorAll('p-accordion-header') as NodeListOf<HTMLElement>,
    ).find((header) => header.textContent?.includes('Seguretat')) as HTMLElement;
    expect(security.querySelector('p-badge')?.textContent?.trim()).toBe('2');
    expect(security.querySelector('.sr-only')?.textContent?.trim()).toBe('2 filtres aplicats');
  });

  it('says which panel opened, so its catalogs can load', async () => {
    await render('tabs');
    const opened: string[] = [];
    fixture.componentInstance.groupOpened.subscribe((id) => opened.push(id));

    (fixture.nativeElement.querySelector('p-accordion-header button, p-accordion-header') as HTMLElement).click();
    fixture.detectChanges();

    expect(opened).toEqual(['responsibles']);
  });
});
