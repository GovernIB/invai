import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { Application, ApplicationStatus } from '@features/applications/applications.model';
import { ApplicationsTable } from '@features/applications/components';
import { ApplicationTableAction } from '@features/applications/components/applications-table/applications-table';
import { ApplicationsService } from '@features/applications/services/applications.service';
import { ResponsiblePeopleService } from '@features/maintenances/responsibles/services/responsible-people.service';
import { SpringPage } from '@models/page.model';
import { MessageService } from 'primeng/api';
import { of, throwError } from 'rxjs';

import { AdministrativeUnitApplications } from './administrative-unit-applications';

class ResizeObserverMock implements ResizeObserver {
  disconnect(): void {}
  observe(): void {}
  unobserve(): void {}
}

globalThis.ResizeObserver ??= ResizeObserverMock;

const INVAI: Application = {
  id: '7',
  code: 'APP-7',
  prefix: 'INV',
  name: 'Invai',
  category: 'DRASSANA',
  informationSystem: 'Instrumental',
  scope: 'Departamental',
  commission: 'Equip directiu',
  department: '',
  administrativeUnit: 'Fundació Bit',
  status: ApplicationStatus.ACTIVE,
  description: '',
  creationDate: '',
  modificationDate: '',
  withdrawalDate: '',
  appResponsibleAuthorizedId: null,
  dir3Mismatch: true,
  incomplete: false,
  missingResponsibleTypes: false,
  missingAuthorized: false,
  missingDevelopmentFields: false,
  missingSystems: false,
  missingDatabases: false,
  missingAccessibilityFields: false,
  missingSecurityData: false,
  missingIntegrationData: false,
};
const OLD = { ...INVAI, id: '8', name: 'Antiga', status: ApplicationStatus.INACTIVE };

const page = (content: Application[], totalElements = content.length) =>
  ({ content, totalElements }) as SpringPage<Application>;

describe('AdministrativeUnitApplications', () => {
  let fixture: ComponentFixture<AdministrativeUnitApplications>;
  let messageService: MessageService;
  const getAdministrativeUnitPage = vi.fn();
  const getPeople = vi.fn();
  const navigate = vi.fn();

  const root = () => fixture.nativeElement as HTMLElement;
  const rows = () => root().querySelectorAll('.p-datatable-tbody > tr.invai-table-consultable-row');
  const table = () =>
    fixture.debugElement.query(By.directive(ApplicationsTable))
      .componentInstance as ApplicationsTable;
  const lastRequest = () => getAdministrativeUnitPage.mock.lastCall;
  const filtersButton = () =>
    root().querySelector<HTMLButtonElement>('app-section-actions button[aria-expanded]')!;
  const filterButton = (label: string) =>
    [...root().querySelectorAll<HTMLButtonElement>('app-search-filters button')].find((button) =>
      button.textContent?.includes(label),
    )!;

  async function render(
    initialPage: SpringPage<Application> | null = page([INVAI], 12),
    initialLoadFailed = false,
  ) {
    await TestBed.configureTestingModule({
      imports: [AdministrativeUnitApplications],
      providers: [
        MessageService,
        { provide: ApplicationsService, useValue: { getAdministrativeUnitPage } },
        { provide: ResponsiblePeopleService, useValue: { getPage: getPeople } },
        { provide: Router, useValue: { navigate } },
      ],
    }).compileComponents();
    messageService = TestBed.inject(MessageService);
    vi.spyOn(messageService, 'add');
    fixture = TestBed.createComponent(AdministrativeUnitApplications);
    fixture.componentRef.setInput('title', 'Aplicacions associades');
    fixture.componentRef.setInput('unitCode', 'A04019281');
    fixture.componentRef.setInput('initialPage', initialPage);
    fixture.componentRef.setInput('initialLoadFailed', initialLoadFailed);
    fixture.detectChanges();
  }

  function click(element: HTMLElement): void {
    element.click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    getAdministrativeUnitPage.mockReset().mockReturnValue(of(page([INVAI, OLD])));
    getPeople.mockReset().mockReturnValue(of({ content: [], totalElements: 0 }));
    navigate.mockReset();
  });

  afterEach(() => vi.useRealTimers());

  it('shows the resolved applications of the unit under its heading without requesting them again', async () => {
    await render();

    expect(root().querySelector('h2')?.textContent?.trim()).toBe('Aplicacions associades');
    expect(getAdministrativeUnitPage).not.toHaveBeenCalled();
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain('Invai');
    expect(root().querySelector('app-search-filters')).toBeNull();
  });

  it('opens the application filters without the administrative unit one', async () => {
    await render();

    click(filtersButton());

    expect(filtersButton().getAttribute('aria-expanded')).toBe('true');
    expect(root().querySelector('app-search-filters h3')?.textContent?.trim()).toBe('Cercador');
    expect(root().querySelector('#applications-filter-application')).not.toBeNull();
    expect(root().querySelector('#applications-filter-administrative-unit')).toBeNull();
  });

  it('searches the applications of this unit with the applied filters, active ones by default', async () => {
    await render();
    click(filtersButton());

    click(filterButton('Cerca'));

    expect(lastRequest()).toEqual([
      'A04019281',
      expect.objectContaining({
        page: 0,
        size: 10,
        statusId: ApplicationStatus.ACTIVE,
        admUnitCode: undefined,
      }),
    ]);
    expect(rows()).toHaveLength(2);
  });

  it('shows the applied filters as chips, never the administrative unit', async () => {
    await render();
    const chips = () =>
      [...root().querySelectorAll('.active-filters__chip')].map((chip) =>
        chip.textContent?.replace(/\s+/g, ' ').trim(),
      );
    expect(chips()).toEqual(['Estat: Actiu']);

    click(filtersButton());
    const form = (
      fixture.componentInstance as unknown as {
        filtersForm: AdministrativeUnitApplications['filtersForm'];
      }
    ).filtersForm;
    form.patchValue({ application: 'Invai', administrativeUnit: 'A04019281' });
    click(filterButton('Cerca'));
    expect(chips()).toEqual(['Aplicació: Invai', 'Estat: Actiu']);

    click(
      root().querySelector<HTMLButtonElement>(
        'button[aria-label="Treu el filtre Aplicació: Invai"]',
      )!,
    );

    expect(form.controls.application.value).toBeNull();
    expect(lastRequest()?.[1]).toMatchObject({
      page: 0,
      applicationName: undefined,
      statusId: ApplicationStatus.ACTIVE,
    });
    expect(chips()).toEqual(['Estat: Actiu']);
  });

  it('pages and sorts on the server', async () => {
    await render();

    table().onPageChange.emit({ first: 10, rows: 10, sortField: 'name', sortOrder: 1 });
    fixture.detectChanges();

    expect(lastRequest()?.[1]).toMatchObject({ page: 1, size: 10, sort: 'name,asc' });
    expect(table().first()).toBe(10);
  });

  it('opens an application in its general tab, to consult or to edit it while it is active', async () => {
    await render();

    table().onSelectAction.emit({ action: ApplicationTableAction.Detail, params: INVAI });
    table().onSelectAction.emit({ action: ApplicationTableAction.Edit, params: INVAI });
    table().onSelectAction.emit({ action: ApplicationTableAction.Edit, params: OLD });

    expect(navigate.mock.calls).toEqual([
      [['/', 'aplicacions', '7', 'general']],
      [['/', 'aplicacions', '7', 'general'], { info: { mode: 'edit', section: 'general' } }],
    ]);
  });

  it('looks up responsible people as the filter is typed', async () => {
    vi.useFakeTimers();
    await render();
    const component = fixture.componentInstance as unknown as {
      onResponsibleSearch: (value: string) => void;
    };

    component.onResponsibleSearch(' ana ');
    vi.advanceTimersByTime(400);

    expect(getPeople).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ page: 0, size: 20, search: 'ana' }),
    );
  });

  it('reports the first page the resolver could not load, and a failed search', async () => {
    await render(null, true);
    expect(messageService.add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        detail: "No s'han pogut carregar les aplicacions.",
      }),
    );

    getAdministrativeUnitPage.mockReturnValue(throwError(() => new Error('403')));
    table().onPageChange.emit({ first: 0, rows: 10 });
    fixture.detectChanges();

    expect(messageService.add).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.itemsList()).toEqual({ items: [], total: 0 });
    expect(fixture.componentInstance.isLoading()).toBe(false);
  });
});
