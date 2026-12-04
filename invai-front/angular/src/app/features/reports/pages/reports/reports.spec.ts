import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { UserPermissions } from '@core/auth/user-permissions.model';
import { provideUserPermissions } from '@core/auth/user-permissions.testing';
import { AdministrativeUnitsService } from '@features/administrative-units/services/administrative-units.service';
import { ApplicationStatus, ApplicationStatusCode } from '@features/applications/applications.model';
import { ResponsiblePeopleService } from '@features/maintenances/responsibles/services/responsible-people.service';
import { MessageService } from 'primeng/api';
import { of, throwError } from 'rxjs';

import {
  ReportFiltersForm,
  ReportRemoteSearch,
} from '../../components/report-filters-form/report-filters-form';
import { ReportTableAction } from '../../components/reports-table/reports-table';
import { ReportFilterGroup } from '../../reports.filters';
import { ApplicationReportRow } from '../../reports.model';
import { ApplicationReportService } from '../../services/application-report.service';
import { ReportFilterOptionsService } from '../../services/report-filter-options.service';
import { Reports } from './reports';
import { REPORTS_RESOLVE_KEY, ReportsResolvedData } from './reports.resolver';

class ResizeObserverMock implements ResizeObserver {
  disconnect(): void {}
  observe(): void {}
  unobserve(): void {}
}

globalThis.ResizeObserver ??= ResizeObserverMock;

// The filter panel has its own spec; here it only has to be placed and wired by the page.
@Component({ selector: 'app-report-filters-form', standalone: true, template: '' })
class ReportFiltersFormStub {
  form = input();
  part = input();
  groups = input<readonly ReportFilterGroup[]>([]);
  options = input();
  loadingOptions = input();
  remoteSuggestions = input();
  remoteLoading = input();
  remoteSearch = output<ReportRemoteSearch>();
  groupOpened = output<string>();
}

const ROW = {
  id: 7,
  code: 'APP-007',
  prefix: 'INV',
  name: 'Invai',
  status: ApplicationStatusCode.ACTIVE,
  category: { id: 1, name: 'Gestió' },
  systems: [{ system: { server: { name: 'app01' }, instance: 'jboss', version: '8' } }],
  responsibles: [],
} as unknown as ApplicationReportRow;

const COLUMNS = [
  { key: 'code', name: 'Codi' },
  { key: 'name', name: 'Nom' },
  { key: 'category', name: 'Categoria' },
  { key: 'status', name: 'Estat' },
  { key: 'systems', name: 'Sistemes' },
  { key: 'links', name: 'Enllaços' },
];

function resolved(overrides: Partial<ReportsResolvedData> = {}): ReportsResolvedData {
  return {
    page: { content: [ROW], totalElements: 31 } as unknown as ReportsResolvedData['page'],
    columns: COLUMNS,
    options: {},
    pageLoadFailed: false,
    optionsLoadFailed: false,
    ...overrides,
  };
}

describe('Reports', () => {
  let fixture: ComponentFixture<Reports>;
  let getPage: ReturnType<typeof vi.fn>;
  let exportReport: ReturnType<typeof vi.fn>;
  let getOptions: ReturnType<typeof vi.fn>;
  let navigate: ReturnType<typeof vi.fn>;
  let messageService: MessageService;

  async function render(
    data = resolved(),
    permissions: Partial<UserPermissions> = {},
  ): Promise<void> {
    getPage = vi.fn(() => of({ content: [ROW], totalElements: 1 }));
    exportReport = vi.fn(() => of({ blob: new Blob(['x']), fileName: 'informe.csv' }));
    getOptions = vi.fn(() => of({ options: { riskLevelIds: [{ value: 1, label: 'Alt' }] }, failed: false }));
    navigate = vi.fn();

    await TestBed.configureTestingModule({
      imports: [Reports],
      providers: [
        MessageService,
        provideUserPermissions(permissions),
        { provide: ActivatedRoute, useValue: { snapshot: { data: { [REPORTS_RESOLVE_KEY]: data } } } },
        { provide: Router, useValue: { navigate } },
        { provide: ApplicationReportService, useValue: { getPage, export: exportReport } },
        { provide: ReportFilterOptionsService, useValue: { getOptions } },
        { provide: ResponsiblePeopleService, useValue: { getPage: vi.fn() } },
        { provide: AdministrativeUnitsService, useValue: { getPage: vi.fn() } },
      ],
    })
      .overrideComponent(Reports, {
        remove: { imports: [ReportFiltersForm] },
        add: { imports: [ReportFiltersFormStub] },
      })
      .compileComponents();

    messageService = TestBed.inject(MessageService);
    fixture = TestBed.createComponent(Reports);
    fixture.detectChanges();
  }

  const headers = () =>
    Array.from(
      fixture.nativeElement.querySelectorAll('app-reports-table th') as NodeListOf<HTMLElement>,
    ).map((header) => header.textContent?.trim());

  it('renders the resolved page with the default columns and headers from the back-end', async () => {
    await render();

    expect(getPage).not.toHaveBeenCalled();
    // The status column hides while the active status is applied; Enllaços is not a default column.
    expect(headers()).toEqual(['Codi', 'Nom', 'Categoria', 'Sistemes', expect.any(String)]);
    const firstRow = fixture.nativeElement.querySelector('app-reports-table tbody tr') as HTMLElement;
    expect(firstRow.textContent).toContain('APP-007');
    expect(firstRow.textContent).toContain('app01 - jboss - 8');
    const panels = () =>
      Array.from(
        fixture.nativeElement.querySelectorAll('app-report-filters-form') as NodeListOf<HTMLElement>,
      );
    expect(panels()).toHaveLength(1);

    // The filters of the tabs are under "Més filtres".
    const moreFilters = Array.from(
      fixture.nativeElement.querySelectorAll('app-search-filters footer button') as NodeListOf<HTMLElement>,
    ).find((button) => button.textContent?.includes('Més filtres')) as HTMLElement;
    moreFilters.click();
    fixture.detectChanges();

    expect(panels()).toHaveLength(2);
    expect(panels()[1].hasAttribute('more-filters')).toBe(true);
  });

  describe('for a user who cannot read the systems nor the security', () => {
    const permissions = { systems: false, security: false };
    const filterForms = () =>
      fixture.debugElement
        .queryAll(By.directive(ReportFiltersFormStub))
        .map((element) => element.componentInstance as ReportFiltersFormStub);
    const openMoreFilters = () => {
      const buttons = fixture.nativeElement.querySelectorAll(
        'app-search-filters footer button',
      ) as NodeListOf<HTMLElement>;
      const button = Array.from(buttons).find((element) =>
        element.textContent?.includes('Més filtres'),
      ) as HTMLElement;
      button.click();
      fixture.detectChanges();
    };

    it('gives both filter parts only the groups and filters they can use', async () => {
      await render(resolved(), permissions);
      openMoreFilters();

      for (const form of filterForms()) {
        const groups = form.groups();
        expect(groups.map(({ id }) => id)).not.toContain('systems');
        expect(groups.map(({ id }) => id)).not.toContain('security');
        const application = groups.find(({ id }) => id === 'application');
        const keys = application?.filters.map(({ key }) => key);
        expect(keys).toContain('categoryIds');
        expect(keys).not.toContain('serverIds');
        expect(keys).not.toContain('databaseIds');
        expect(keys).not.toContain('environmentIds');
      }
      expect(filterForms()).toHaveLength(2);
    });

    it('offers no column of those sections, not even when the headers fail to load', async () => {
      await render(resolved({ columns: null }), permissions);
      const component = fixture.componentInstance as unknown as {
        ALL_TABLE_COLUMNS: { key: string }[];
      };
      const keys = component.ALL_TABLE_COLUMNS.map(({ key }) => key);

      expect(keys).toContain('code');
      expect(keys).toContain('responsibles');
      expect(keys).not.toContain('systems');
      expect(keys).not.toContain('databases');
      expect(keys).not.toContain('measures');
      expect(headers()).not.toContain('systems');
    });

    it('loads no catalog of a panel they cannot read', async () => {
      await render(resolved(), permissions);

      (fixture.componentInstance as unknown as { onGroupOpened(id: string): void }).onGroupOpened(
        'security',
      );

      expect(getOptions).not.toHaveBeenCalled();
    });
  });

  it('falls back to the column keys and reports the failure when the page cannot load', async () => {
    const add = vi.spyOn(MessageService.prototype, 'add');
    await render(resolved({ page: null, columns: null, pageLoadFailed: true }));

    expect(headers()).toContain('code');
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }));
  });

  it('searches with the applied filters from the first page', async () => {
    await render();
    const component = fixture.componentInstance as unknown as {
      filtersForm: Reports['filtersForm'];
      onFilterSearch(): void;
    };
    component.filtersForm.patchValue({ status: null, fieldIds: [3], prefix: ' INV ' });

    component.onFilterSearch();

    expect(getPage).toHaveBeenCalledWith(
      expect.objectContaining({ statusIds: [], fieldIds: [3], prefix: ' INV ' }),
      { page: 0, size: 10, sort: undefined },
    );
    // With every status applied, the status column shows.
    fixture.detectChanges();
    expect(headers()).toContain('Estat');
  });

  const chipTexts = () =>
    Array.from(
      fixture.nativeElement.querySelectorAll(
        'app-active-filters .active-filters__text',
      ) as NodeListOf<HTMLElement>,
    ).map((chip) => chip.textContent?.replace(/\s+/g, ' ').trim());

  it('shows the applied filters as chips over the table, not the ones still being typed', async () => {
    await render(
      resolved({ options: { categoryIds: [{ value: 3, label: 'Habitatge i Territori' }] } }),
    );
    const component = fixture.componentInstance as unknown as {
      filtersForm: Reports['filtersForm'];
      onFilterSearch(): void;
    };
    const chips = fixture.nativeElement.querySelector('app-active-filters') as HTMLElement;
    const table = fixture.nativeElement.querySelector('app-reports-table') as HTMLElement;
    expect(chips.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(chipTexts()).toEqual(['Estat: Actiu']);

    component.filtersForm.patchValue({
      categoryIds: [3],
      responsibleIds: [{ id: 5, label: 'Anna Puig' }],
      incomplete: true,
      hasData: false,
    });
    fixture.detectChanges();
    expect(chipTexts()).toEqual(['Estat: Actiu']);

    component.onFilterSearch();
    fixture.detectChanges();

    // In the order of the panels; the incomplete-data switch shows only its label while on.
    expect(chipTexts()).toEqual([
      'Dades incompletes',
      'Categories: Habitatge i Territori',
      'Responsables: Anna Puig',
      'Estat: Actiu',
      'Amb dades obertes o de reutilització: No',
    ]);
  });

  it('takes a filter out with its chip and searches again from the first page', async () => {
    await render();
    const component = fixture.componentInstance as unknown as {
      filtersForm: Reports['filtersForm'];
      onPageChange(event: object): void;
      tableFirst(): number;
    };
    component.onPageChange({ first: 20, rows: 10 });
    getPage.mockClear();

    const remove = fixture.nativeElement.querySelector(
      'app-active-filters button[aria-label="Treu el filtre Estat: Actiu"]',
    ) as HTMLButtonElement;
    remove.click();
    fixture.detectChanges();

    expect(component.filtersForm.controls.status.value).toBeNull();
    expect(component.tableFirst()).toBe(0);
    expect(getPage).toHaveBeenCalledWith(expect.objectContaining({ statusIds: [] }), {
      page: 0,
      size: 10,
      sort: undefined,
    });
    expect(chipTexts()).toEqual([]);
    expect(fixture.nativeElement.querySelector('app-active-filters [role="group"]')).toBeNull();
  });

  it('asks the server for the page and order the table wants', async () => {
    await render();
    const component = fixture.componentInstance as unknown as {
      onPageChange(event: object): void;
    };

    component.onPageChange({ first: 20, rows: 10, sortField: 'category.name', sortOrder: -1 });

    expect(getPage).toHaveBeenCalledWith(expect.objectContaining({ statusIds: [ApplicationStatus.ACTIVE] }), {
      page: 2,
      size: 10,
      sort: 'category.name,desc',
    });
  });

  it('exports the applied filters with the visible columns in the order of the table', async () => {
    await render();
    const component = fixture.componentInstance as unknown as {
      onPageChange(event: object): void;
      onExport(): void;
    };
    component.onPageChange({ first: 0, rows: 10, sortField: 'name', sortOrder: 1 });
    const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    component.onExport();

    expect(exportReport).toHaveBeenCalledWith(
      expect.objectContaining({ statusIds: [ApplicationStatus.ACTIVE] }),
      ['code', 'name', 'category', 'systems'],
      'name,asc',
    );
    expect(download).toHaveBeenCalledTimes(1);
  });

  it('does not export an empty report', async () => {
    await render(resolved({ page: { content: [], totalElements: 0 } as unknown as ReportsResolvedData['page'] }));
    const add = vi.spyOn(messageService, 'add');

    (fixture.componentInstance as unknown as { onExport(): void }).onExport();

    expect(exportReport).not.toHaveBeenCalled();
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ severity: 'info' }));
  });

  it('reports a failed export', async () => {
    await render();
    exportReport.mockReturnValue(throwError(() => new Error('export')));
    const add = vi.spyOn(messageService, 'add');

    (fixture.componentInstance as unknown as { onExport(): void }).onExport();

    expect(add).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }));
  });

  it('loads the catalogs of a tab once, the first time its panel opens', async () => {
    await render();
    const component = fixture.componentInstance as unknown as {
      onGroupOpened(id: string): void;
      filterOptions(): object;
    };

    component.onGroupOpened('security');
    component.onGroupOpened('security');
    component.onGroupOpened('accessibility');

    expect(getOptions).toHaveBeenCalledTimes(1);
    expect(getOptions).toHaveBeenCalledWith([
      'identityProviderIds',
      'ensSubjectIds',
      'personalDataProcessingIds',
      'measureTypeIds',
      'ensRequirementIds',
      'riskLevelIds',
      'riskFieldIds',
      'webContextIds',
      'webContextFieldIds',
    ]);
    expect(component.filterOptions()).toEqual({ riskLevelIds: [{ value: 1, label: 'Alt' }] });
  });

  it('opens the general tab of the application of a row', async () => {
    await render();
    const component = fixture.componentInstance as unknown as {
      onRowAction(action: object): void;
    };

    component.onRowAction({ action: ReportTableAction.View, params: { id: 7, cells: {} } });

    expect(navigate).toHaveBeenCalledWith(['/', 'aplicacions', 7, 'general']);
  });
});
