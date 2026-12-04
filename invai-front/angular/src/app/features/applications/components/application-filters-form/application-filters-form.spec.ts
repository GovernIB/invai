import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { AdministrativeUnitSearchState } from '@features/administrative-units/administrative-unit-search.state';
import { AdministrativeUnitsService } from '@features/administrative-units/services/administrative-units.service';
import { CommissionType } from '@features/commissions/commissions.model';
import { AutoComplete } from 'primeng/autocomplete';
import { Select } from 'primeng/select';
import { ToggleSwitch } from 'primeng/toggleswitch';

import { ApplicationInfrastructureFilterOptions } from '../../applications.model';
import { createApplicationFiltersForm } from '../../forms/application-form.factory';
import { ApplicationSelectOptions } from '../../services/application-options.service';
import { ApplicationFilterLabels, ApplicationFiltersForm } from './application-filters-form';

const LABELS: ApplicationFilterLabels = {
  prefix: 'Prefix',
  application: 'Aplicació',
  category: 'Categoria',
  informationSystem: "Sistema d'informació",
  scope: 'Àmbit',
  administrativeUnit: 'Unitat administrativa',

  status: 'Estat',
  responsible: 'Responsable',
  database: 'Bases de dades',
  server: 'Servidor',
  environment: 'Entorn',
  incomplete: 'Incomplets',
  responsibleEmpty: "No s'han trobat persones actives",
  responsibleLoading: 'Cercant persones responsables…',
};

const OPTIONS: ApplicationSelectOptions = {
  categories: [{ label: 'Categoria', value: 1 }],
  informationSystems: [{ label: 'Sistema', value: 2 }],
  scopes: [{ label: 'Àmbit', value: 3 }],
  commissions: [
    {
      label: 'Comissió',
      value: 4,
      expedientNumber: 'EXP-4',
      approvalDate: '2026-07-14',
      commissionType: CommissionType.TECNICA,
    },
  ],

};

const INFRASTRUCTURE_OPTIONS: ApplicationInfrastructureFilterOptions = {
  databases: [{ label: 'INVAI', value: 8 }],
  servers: [{ label: 'app01.caib.es', value: 5 }],
  environments: [{ label: 'Producció', value: 3 }],
};

describe('ApplicationFiltersForm', () => {
  let fixture: ComponentFixture<ApplicationFiltersForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ providers: [{ provide: AdministrativeUnitsService, useValue: { getPage: vi.fn() } }], imports: [ApplicationFiltersForm] }).compileComponents();
    fixture = TestBed.createComponent(ApplicationFiltersForm);
    fixture.componentRef.setInput('form', createApplicationFiltersForm(new FormBuilder()));
    fixture.componentRef.setInput('dir3', TestBed.runInInjectionContext(() => new AdministrativeUnitSearchState(fixture.componentInstance.form().controls.administrativeUnit)));
    fixture.componentRef.setInput('labels', LABELS);
    fixture.componentRef.setInput('options', OPTIONS);
    fixture.componentRef.setInput('infrastructureOptions', INFRASTRUCTURE_OPTIONS);
    fixture.detectChanges();
  });

  it('should render context-prefixed ids and the inline incomplete toggle', () => {
    expect(fixture.nativeElement.querySelector('#applications-filter-prefix')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('#applications-filter-commission')).toBeNull();
    expect(fixture.nativeElement.querySelector('#applications-filter-description')).toBeNull();
    expect(fixture.nativeElement.querySelector('#applications-filter-responsible')).toBeTruthy();

    const responsible = fixture.debugElement.query(By.directive(AutoComplete))
      .componentInstance as AutoComplete;
    expect(responsible.inputId).toBe('applications-filter-responsible');
    expect(responsible.ariaLabelledBy).toBe('applications-filter-responsible-label');
    expect(responsible.forceSelection).toBe(true);
    expect(responsible.optionLabel).toBe('label');
    expect(responsible.minLength).toBe(1);
    expect(responsible.showClear).toBe(true);

    const toggleDebug = fixture.debugElement.query(By.directive(ToggleSwitch));
    const toggle = toggleDebug.componentInstance as ToggleSwitch;
    expect(toggle.inputId).toBe('applications-filter-incomplete');
    expect(toggle.ariaLabelledBy).toBe('applications-filter-incomplete-label');
    expect(toggleDebug.nativeElement.parentElement.classList.contains('items-center')).toBe(true);

    // Estat closes the panel, after the switch, as in every filter panel.
    const lastRow = fixture.nativeElement.querySelector(
      '.application-filter-row--state',
    ) as HTMLElement;
    expect(lastRow.firstElementChild?.contains(toggleDebug.nativeElement)).toBe(true);
    expect(
      lastRow.lastElementChild?.querySelector('#applications-filter-status-label'),
    ).not.toBeNull();
  });

  it('should float the administrative unit label like the other filters', () => {
    const label = fixture.nativeElement.querySelector('#applications-filter-administrative-unit-label') as HTMLLabelElement;
    const select = fixture.nativeElement.querySelector('p-select:has(#applications-filter-administrative-unit)') as HTMLElement;

    expect(label.parentElement?.tagName).toBe('P-FLOATLABEL');
    expect(label.classList.contains('text-xs')).toBe(false);
    expect(label.getAttribute('for')).toBe('applications-filter-administrative-unit');
    expect(select.parentElement).toBe(label.parentElement);
    expect(select.classList.contains('p-inputwrapper-filled')).toBe(false);

    fixture.componentInstance.form().controls.administrativeUnit.setValue('A04003003');
    fixture.detectChanges();

    expect(select.classList.contains('p-inputwrapper-filled')).toBe(true);
  });

  it('leaves the administrative unit filter out when no unit search is given', () => {
    const identityRow = fixture.nativeElement.querySelector(
      '.application-filter-row--identity',
    ) as HTMLElement;
    expect(identityRow.classList.contains('application-filter-row--without-unit')).toBe(false);

    fixture.componentRef.setInput('dir3', null);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#applications-filter-administrative-unit')).toBeNull();
    expect(fixture.nativeElement.querySelector('#applications-filter-scope')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('#applications-filter-responsible')).toBeTruthy();
    // The other five filters of the row share the width of the missing one.
    expect(identityRow.classList.contains('application-filter-row--without-unit')).toBe(true);
  });

  it('should use the application and infrastructure catalog options', () => {
    const selects = fixture.debugElement
      .queryAll(By.directive(Select))
      .map((debugElement) => debugElement.componentInstance as Select);

    expect(selects.find(({ inputId }) => inputId === 'applications-filter-category')?.options).toEqual(
      OPTIONS.categories,
    );
    expect(selects.find(({ inputId }) => inputId === 'applications-filter-status')?.options).toEqual([
      { label: 'Actiu', value: 1 },
      { label: 'Inactiu', value: 2 },
    ]);
    const database = selects.find(({ inputId }) => inputId === 'applications-filter-database');
    expect(database?.ariaLabelledBy).toBe('applications-filter-database-label');
    expect(database?.options).toEqual(INFRASTRUCTURE_OPTIONS.databases);
    expect(selects.find(({ inputId }) => inputId === 'applications-filter-server')?.options).toEqual(
      INFRASTRUCTURE_OPTIONS.servers,
    );
    expect(selects.find(({ inputId }) => inputId === 'applications-filter-environment')?.options).toEqual(
      INFRASTRUCTURE_OPTIONS.environments,
    );
  });

  it('should filter catalog selectors but not the local status selector', () => {
    const selects = fixture.debugElement
      .queryAll(By.directive(Select))
      .map((debugElement) => debugElement.componentInstance as Select);
    const status = selects.find(
      (select) => select.inputId === 'applications-filter-status',
    );
    const catalogs = selects.filter((select) => select !== status);

    expect(catalogs).toHaveLength(7);
    expect(catalogs.every((select) => select.filter === true)).toBe(true);
    expect(catalogs.every((select) => Boolean(select.ariaFilterLabel))).toBe(
      true,
    );
    expect(status?.filter).toBeFalsy();
    expect(status?.ariaFilterLabel).toBeFalsy();
  });
});
