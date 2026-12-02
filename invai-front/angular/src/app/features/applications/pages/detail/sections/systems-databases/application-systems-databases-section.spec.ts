import { ServerCatalogService } from '@features/systems/services/server-catalog.service';
import { DatabaseVendorCatalogService } from '@features/systems/services/database-vendor-catalog.service';
import { ServerFiltersFormGroup } from '@features/systems/forms/server-filters-form.factory';
import { DatabaseFiltersFormGroup } from '@features/systems/forms/database-filters-form.factory';
import { InfrastructureSystem, DatabaseRecord } from '@features/systems/systems.model';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { DatabasesService } from '@features/systems/services/databases.service';
import { SystemsService } from '@features/systems/services/systems.service';
import { InfrastructureStatus } from '@features/systems/systems.model';
import { SpringPage } from '@models/page.model';
import { KeyLabel } from '@models/table.model';
import { By } from '@angular/platform-browser';
import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { Editor } from 'primeng/editor';
import { TableLazyLoadEvent } from 'primeng/table';
import { Observable, Subject, of } from 'rxjs';

import {
  ApplicationDatabaseRelationDialog,
  ApplicationInfrastructureList,
  ApplicationInfrastructureTableAction,
  ApplicationSystemRelationDialog,
} from '../../../../components';
import {
  ApplicationDatabase,
  ApplicationDatabaseFilters,
  ApplicationDatabasesPageParams,
  ApplicationInfrastructureStatus,
  ApplicationOutput,
  ApplicationServer,
  ApplicationServerFilters,
  ApplicationSystemsPageParams,
  ApplicationStatus,
} from '../../../../applications.model';
import { ApplicationDatabasesService } from '../../../../services/application-databases.service';
import { ApplicationDevelopmentService } from '../../../../services/application-development.service';
import { ApplicationSystemsService } from '../../../../services/application-systems.service';
import { ApplicationSystemDatabaseService } from '../../../../services/application-system-database.service';
import { ApplicationsService } from '../../../../services/applications.service';
import {
  ApplicationDatabaseRelationFormGroup,
  ApplicationSystemRelationFormGroup,
} from '../../../../forms/application-infrastructure-relation-forms.factory';
import { ApplicationDetailState } from '../../application-detail-state';
import { ApplicationSystemsDatabasesSection } from './application-systems-databases-section';
import {
  APPLICATION_SYSTEMS_DATABASES_RESOLVE_KEY,
  ApplicationSystemsDatabasesResolvedData,
} from './application-systems-databases-section.resolver';

class ResizeObserverMock implements ResizeObserver {
  disconnect(): void {}
  observe(): void {}
  unobserve(): void {}
}

globalThis.ResizeObserver ??= ResizeObserverMock;

const SERVER: ApplicationServer = {
  id: 10,
  informationSystemDbId: 70,
  systemId: 5,
  deletedAt: null,
  environment: 'Producció',
  server: 'app01.caib.es',
  instance: 'jboss',
  port: 8080,
  version: '7.4',
  status: 'Actiu',
  observations: '',
  catalogItem: {
    id: 5,
    environment: 'Producció',
    server: 'app01.caib.es',
    instance: 'jboss',
    port: 8080,
    version: '7.4',
    description: '',
    source: null!,
  },
};
const DATABASE: ApplicationDatabase = {
  id: 20,
  informationSystemDbId: 70,
  databaseId: 8,
  deletedAt: null,
  environment: 'Producció',
  server: 'db01.caib.es',
  database: 'invai_svc',
  service: 'invai_svc',
  port: 5432,
  type: 'Relacional',
  status: 'Actiu',
  observations: '',
  catalogItem: {
    id: 8,
    environment: 'Producció',
    server: 'db01.caib.es',
    service: 'invai_svc',
    port: 5432,
    databaseType: 'Relacional',
    description: '',
    source: null!,
  },
};

interface SectionAccess {
  systemCatalogFiltersForm: ServerFiltersFormGroup;
  databaseCatalogFiltersForm: DatabaseFiltersFormGroup;
  systemCatalogQuickSearch: () => string;
  databaseCatalogQuickSearch: () => string;
  systemCatalog: () => { total: number };
  databaseCatalog: () => { total: number };
  isSystemCatalogLoading: () => boolean;
  isDatabaseCatalogLoading: () => boolean;
  systemCatalogFilterCount: () => number;
  databaseCatalogFilterCount: () => number;
  closeSystemDialog: () => void;
  closeDatabaseDialog: () => void;
  onCatalogQuickSearch: (kind: 'system' | 'database', value: string) => void;
  applyCatalogFilters: (kind: 'system' | 'database') => void;
  resetCatalogSearch: (kind: 'system' | 'database') => void;
  servers: () => { items: ApplicationServer[]; total: number };
  databases: () => { items: ApplicationDatabase[]; total: number };
  isServersLoading: () => boolean;
  isDatabasesLoading: () => boolean;
  onServersPageChange: (event: TableLazyLoadEvent) => void;
  onDatabasesPageChange: (event: TableLazyLoadEvent) => void;
  onServerFilterSearch: () => void;
  onDatabaseFilterSearch: () => void;
  onServerFilterReset: () => void;
  onDatabaseFilterReset: () => void;
  serverFiltersForm: {
    patchValue: (value: Partial<ApplicationServerFilters>) => void;
    getRawValue: () => ApplicationServerFilters;
  };
  databaseFiltersForm: {
    patchValue: (value: Partial<ApplicationDatabaseFilters>) => void;
    getRawValue: () => ApplicationDatabaseFilters;
  };
  serverFirst: () => number;
  selectedServerFilters: () => number;
  onDocumentation: () => void;
  openSystemCreateDialog: () => void;
  openDatabaseCreateDialog: () => void;
  onSystemCatalogPageChange: (event: TableLazyLoadEvent) => void;
  onDatabaseCatalogPageChange: (event: TableLazyLoadEvent) => void;
  onSystemTableAction: (event: {
    action: ApplicationInfrastructureTableAction;
    params: ApplicationServer;
  }) => void;
  onDatabaseTableAction: (event: {
    action: ApplicationInfrastructureTableAction;
    params: ApplicationDatabase;
  }) => void;
  submitSystemRelation: () => void;
  submitDatabaseRelation: () => void;
  save: () => void;
  confirmDelete: () => void;
  systemRelationForm: ApplicationSystemRelationFormGroup;
  databaseRelationForm: ApplicationDatabaseRelationFormGroup;
  systemDialogVisible: () => boolean;
  databaseDialogVisible: () => boolean;
  systemDialogMode: () => 'create' | 'view';
  databaseDialogMode: () => 'create' | 'view';
  deleteDialogVisible: () => boolean;
}

interface InfrastructureListAccess {
  appliedStatus: () => ApplicationInfrastructureStatus | null;
  selectedColumns: {
    update(updateFn: (columns: KeyLabel[]) => KeyLabel[]): void;
  };
  visibleColumns: () => KeyLabel[];
}

describe('ApplicationSystemsDatabasesSection', () => {
  let fixture: ComponentFixture<ApplicationSystemsDatabasesSection>;
  let messageService: MessageService;
  let detailState: ApplicationDetailState;
  let getSystemsPage: ReturnType<typeof vi.fn>;
  let getDatabasesPage: ReturnType<typeof vi.fn>;
  let createSystemRelation: ReturnType<typeof vi.fn>;
  let deleteSystemRelation: ReturnType<typeof vi.fn>;
  let createDatabaseRelation: ReturnType<typeof vi.fn>;
  let deleteDatabaseRelation: ReturnType<typeof vi.fn>;
  let getSystemsCatalog: ReturnType<typeof vi.fn>;
  let getDatabasesCatalog: ReturnType<typeof vi.fn>;
  let clearSystemsCache: ReturnType<typeof vi.fn>;
  let clearDatabasesCache: ReturnType<typeof vi.fn>;
  let createSystemDatabase: ReturnType<typeof vi.fn>;
  let systemsRequests: Subject<SpringPage<ApplicationServer>>[];
  let databasesRequests: Subject<SpringPage<ApplicationDatabase>>[];
  let routeData: Record<string, ApplicationSystemsDatabasesResolvedData>;

  beforeEach(async () => {
    systemsRequests = [];
    databasesRequests = [];
    getSystemsPage = vi.fn(
      (_params: ApplicationSystemsPageParams): Observable<SpringPage<ApplicationServer>> => {
        const request = new Subject<SpringPage<ApplicationServer>>();
        systemsRequests.push(request);
        return request;
      },
    );
    getDatabasesPage = vi.fn(
      (_params: ApplicationDatabasesPageParams): Observable<SpringPage<ApplicationDatabase>> => {
        const request = new Subject<SpringPage<ApplicationDatabase>>();
        databasesRequests.push(request);
        return request;
      },
    );
    createSystemRelation = vi.fn(() => of({}));
    deleteSystemRelation = vi.fn(() => of(undefined));
    createDatabaseRelation = vi.fn(() => of({}));
    deleteDatabaseRelation = vi.fn(() => of(undefined));
    getSystemsCatalog = vi.fn(() => of(page([])));
    getDatabasesCatalog = vi.fn(() => of(page([])));
    clearSystemsCache = vi.fn();
    clearDatabasesCache = vi.fn();
    createSystemDatabase = vi.fn(() =>
      of({
        id: 71,
        application: { id: 7 },
        observation: '<p>Noves observacions</p>',
        deletedAt: null,
      }),
    );
    routeData = {
      [APPLICATION_SYSTEMS_DATABASES_RESOLVE_KEY]: resolvedData(),
    };

    await TestBed.configureTestingModule({
      imports: [ApplicationSystemsDatabasesSection],
      providers: [
        ApplicationDetailState,
        MessageService,
        { provide: ServerCatalogService, useValue: { getActiveOptions: vi.fn(() => of([])) } },
        {
          provide: DatabaseVendorCatalogService,
          useValue: { getActiveOptions: vi.fn(() => of([])) },
        },
        {
          provide: ApplicationsService,
          useValue: {
            refreshById: vi.fn(() =>
              of({
                appSecurityId: null,
                incomplete: false,
                missingResponsibleTypes: false,
                missingAuthorized: false,
                missingDevelopmentFields: false,
                missingSystems: false,
                missingDatabases: false,
                missingAccessibilityFields: false,
                missingSecurityData: false,
              }),
            ),
          },
        },
        {
          provide: ApplicationDevelopmentService,
          useValue: {},
        },
        {
          provide: ApplicationSystemDatabaseService,
          useValue: { create: createSystemDatabase, update: vi.fn() },
        },
        {
          provide: SystemsService,
          useValue: { getAll: getSystemsCatalog, clearCache: clearSystemsCache },
        },
        {
          provide: DatabasesService,
          useValue: { getAll: getDatabasesCatalog, clearCache: clearDatabasesCache },
        },
        { provide: ActivatedRoute, useValue: { snapshot: { data: routeData } } },
        {
          provide: ApplicationSystemsService,
          useValue: {
            getPage: getSystemsPage,
            create: createSystemRelation,
            delete: deleteSystemRelation,
          },
        },
        {
          provide: ApplicationDatabasesService,
          useValue: {
            getPage: getDatabasesPage,
            create: createDatabaseRelation,
            delete: deleteDatabaseRelation,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ApplicationSystemsDatabasesSection);
    messageService = TestBed.inject(MessageService);
    detailState = TestBed.inject(ApplicationDetailState);
    detailState.application.set({
      id: '7',
      status: ApplicationStatus.ACTIVE,
    } as never);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => vi.useRealTimers());

  it.each(['system', 'database'] as const)(
    'combines %s catalog search with applied filters, preserving selection only across pages',
    (kind) => {
      vi.useFakeTimers();
      const section = accessSection();
      const isSystem = kind === 'system';
      const getCatalog = isSystem ? getSystemsCatalog : getDatabasesCatalog;
      const otherCatalog = isSystem ? getDatabasesCatalog : getSystemsCatalog;
      const selection = isSystem
        ? section.systemRelationForm.controls.system
        : section.databaseRelationForm.controls.database;
      const paginate = isSystem
        ? section.onSystemCatalogPageChange.bind(section)
        : section.onDatabaseCatalogPageChange.bind(section);
      if (isSystem)
        section.systemCatalogFiltersForm.patchValue({
          serverId: 3,
          instance: ' jboss ',
          version: ' 7 ',
        });
      else
        section.databaseCatalogFiltersForm.patchValue({
          serverId: 4,
          service: ' invai ',
          databaseTypeId: 6,
        });
      section.applyCatalogFilters(kind);
      getCatalog.mockClear();
      selection.setValue((isSystem ? SERVER.catalogItem : DATABASE.catalogItem) as never);
      paginate({ first: 20, rows: 10, sortField: 'server.name', sortOrder: -1 });
      expect(selection.value).not.toBeNull();
      getCatalog.mockClear();

      section.onCatalogQuickSearch(kind, ' app ');
      vi.advanceTimersByTime(399);
      expect(getCatalog).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(getCatalog).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          page: 0,
          size: 10,
          sort: 'server.name,desc',
          search: 'app',
          statusId: 1,
          unassignedToInformationSystemDbId: 70,
          ...(isSystem
            ? { serverId: 3, instance: 'jboss', version: '7' }
            : { serverId: 4, service: 'invai', databaseTypeId: 6 }),
        }),
      );
      expect(selection.value).toBeNull();
      expect(otherCatalog).not.toHaveBeenCalled();

      // Pending edits do not affect pagination until Search is pressed.
      if (isSystem) section.systemCatalogFiltersForm.patchValue({ serverId: 99 });
      else section.databaseCatalogFiltersForm.patchValue({ serverId: 99 });
      paginate({ first: 10, rows: 10 });
      expect(getCatalog).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, search: 'app', serverId: isSystem ? 3 : 4 }),
      );
      section.applyCatalogFilters(kind);
      expect(getCatalog).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 0, search: 'app', serverId: 99 }),
      );
    },
  );

  it.each(['system', 'database'] as const)(
    'clears %s criteria and cancels pending searches on reset and close',
    (kind) => {
      vi.useFakeTimers();
      const section = accessSection();
      const getCatalog = kind === 'system' ? getSystemsCatalog : getDatabasesCatalog;
      section.onCatalogQuickSearch(kind, 'stale');
      section.resetCatalogSearch(kind);
      getCatalog.mockClear();
      vi.advanceTimersByTime(400);
      expect(getCatalog).not.toHaveBeenCalled();
      expect(
        kind === 'system'
          ? section.systemCatalogQuickSearch()
          : section.databaseCatalogQuickSearch(),
      ).toBe('');
      expect(
        kind === 'system'
          ? section.systemCatalogFilterCount()
          : section.databaseCatalogFilterCount(),
      ).toBe(0);
      section.onCatalogQuickSearch(kind, 'closed');
      if (kind === 'system') section.closeSystemDialog();
      else section.closeDatabaseDialog();
      vi.advanceTimersByTime(400);
      expect(getCatalog).not.toHaveBeenCalled();
    },
  );

  it.each(['system', 'database'] as const)(
    'ignores obsolete %s catalog responses and recovers after errors',
    (kind) => {
      const section = accessSection();
      const getCatalog = kind === 'system' ? getSystemsCatalog : getDatabasesCatalog;
      const oldRequest = new Subject<SpringPage<InfrastructureSystem | DatabaseRecord>>();
      const newRequest = new Subject<SpringPage<InfrastructureSystem | DatabaseRecord>>();
      const retry = new Subject<SpringPage<InfrastructureSystem | DatabaseRecord>>();
      getCatalog
        .mockReturnValueOnce(oldRequest)
        .mockReturnValueOnce(newRequest)
        .mockReturnValueOnce(retry);
      const catalog = kind === 'system' ? section.systemCatalog : section.databaseCatalog;
      const loading =
        kind === 'system' ? section.isSystemCatalogLoading : section.isDatabaseCatalogLoading;
      section.applyCatalogFilters(kind);
      oldRequest.next(page([], 12));
      expect(catalog().total).toBe(12);
      section.applyCatalogFilters(kind);
      expect(loading()).toBe(true);
      expect(catalog().total).toBe(12);
      oldRequest.next(page([], 999));
      oldRequest.complete();
      expect(loading()).toBe(true);
      expect(catalog().total).toBe(12);
      newRequest.error(new Error('network'));
      expect(loading()).toBe(false);
      expect(catalog().total).toBe(12);
      section.applyCatalogFilters(kind);
      retry.next(page([], 5));
      retry.complete();
      expect(catalog().total).toBe(5);
      expect(loading()).toBe(false);
    },
  );

  it.each(['system', 'database'] as const)(
    'opens %s filters collapsed, renders labelled fields and resets on reopening',
    (kind) => {
      const section = accessSection();
      detailState.startEditing('systems-databases');
      const open = () =>
        kind === 'system' ? section.openSystemCreateDialog() : section.openDatabaseCreateDialog();
      const close = () =>
        kind === 'system' ? section.closeSystemDialog() : section.closeDatabaseDialog();
      open();
      fixture.detectChanges();
      const dialogSelector = `app-application-${kind}-relation-dialog`;
      let dialog = fixture.nativeElement.querySelector(dialogSelector) as HTMLElement;
      expect(dialog.querySelector('app-search-filters')).toBeNull();
      expect(
        dialog.querySelector('app-section-actions input')?.getAttribute('aria-label'),
      ).toContain('Cerca ràpida');
      const filterButton = dialog.querySelector(
        '.section-actions__buttons button',
      ) as HTMLButtonElement;
      expect(filterButton.getAttribute('aria-expanded')).toBe('false');
      filterButton.click();
      fixture.detectChanges();
      expect(filterButton.getAttribute('aria-expanded')).toBe('true');
      expect(dialog.querySelector('app-search-filters')).not.toBeNull();
      const prefix = `application-${kind}-catalog-filter`;
      expect(dialog.querySelector(`#${prefix}-status`)).toBeNull();
      expect(dialog.querySelector(`label[for="${prefix}-server"]`)?.textContent).toContain(
        'Servidor',
      );
      const form =
        kind === 'system' ? section.systemCatalogFiltersForm : section.databaseCatalogFiltersForm;
      form.patchValue({ serverId: 3 });
      section.onCatalogQuickSearch(kind, 'app');
      section.applyCatalogFilters(kind);
      expect(
        kind === 'system'
          ? section.systemCatalogFilterCount()
          : section.databaseCatalogFilterCount(),
      ).toBe(1);
      close();
      fixture.detectChanges();
      open();
      fixture.detectChanges();
      dialog = fixture.nativeElement.querySelector(dialogSelector);
      expect(dialog.querySelector('app-search-filters')).toBeNull();
      expect(form.controls.serverId.value).toBeNull();
      expect(
        kind === 'system'
          ? section.systemCatalogQuickSearch()
          : section.databaseCatalogQuickSearch(),
      ).toBe('');
      expect(TestBed.inject(ServerCatalogService).getActiveOptions).toHaveBeenCalledExactlyOnceWith(
        kind === 'system' ? 'APPLICATION' : 'DATABASE',
      );
      if (kind === 'database')
        expect(
          TestBed.inject(DatabaseVendorCatalogService).getActiveOptions,
        ).toHaveBeenCalledOnce();
    },
  );

  it('renders both resolved pages without requesting them again', () => {
    const lists = fixture.debugElement.queryAll(By.directive(ApplicationInfrastructureList));

    expect(lists).toHaveLength(2);
    expect(lists[0].componentInstance.title()).toBe('Servidors');
    expect(lists[1].componentInstance.title()).toBe('Bases de dades');
    expect(lists[0].componentInstance.itemsList()).toEqual({ items: [SERVER], total: 17 });
    expect(lists[1].componentInstance.itemsList()).toEqual({ items: [DATABASE], total: 8 });
    expect(getSystemsPage).not.toHaveBeenCalled();
    expect(getDatabasesPage).not.toHaveBeenCalled();
  });

  it('renders the standardized descriptive section title', () => {
    const title = fixture.nativeElement.querySelector(
      '.application-detail-section-layout__title',
    ) as HTMLHeadingElement;

    expect(title.textContent?.trim()).toBe('Infraestructura de sistemes i bases de dades');
    expect(title.id).toBe('application-systems-databases-section-title');
  });

  it('enables infrastructure mutations only during this tab edit session', () => {
    const section = accessSection();
    let lists = fixture.debugElement.queryAll(By.directive(ApplicationInfrastructureList));

    expect(lists.every((list) => list.componentInstance.isReadOnly())).toBe(true);
    expect(lists.every((list) => !list.componentInstance.showActions())).toBe(true);
    expect(fixture.nativeElement.querySelectorAll('.invai-table-actions-column')).toHaveLength(0);
    section.openSystemCreateDialog();
    expect(section.systemDialogVisible()).toBe(false);

    detailState.startEditing('systems-databases');
    fixture.detectChanges();
    lists = fixture.debugElement.queryAll(By.directive(ApplicationInfrastructureList));

    expect(lists.every((list) => !list.componentInstance.isReadOnly())).toBe(true);
    expect(lists.every((list) => list.componentInstance.showActions())).toBe(true);
    expect(
      fixture.nativeElement.querySelectorAll('.invai-table-actions-column').length,
    ).toBeGreaterThan(0);
  });

  it('keeps relation mutations unavailable until the grouping exists', () => {
    recreateWithResolvedData({
      ...resolvedData(),
      informationSystemDbId: null,
      systemCatalogPage: null,
      databaseCatalogPage: null,
      systemDatabase: null,
    });
    const section = accessSection();
    detailState.startEditing('systems-databases');
    fixture.detectChanges();

    const lists = fixture.debugElement.queryAll(By.directive(ApplicationInfrastructureList));
    expect(lists.every((list) => list.componentInstance.isReadOnly())).toBe(true);
    expect(lists.every((list) => list.componentInstance.showActions())).toBe(true);
    const actionButtons = fixture.nativeElement.querySelectorAll(
      '.invai-table-actions-column button',
    ) as NodeListOf<HTMLButtonElement>;
    expect(actionButtons.length).toBeGreaterThan(0);
    expect([...actionButtons].every((button) => button.disabled)).toBe(true);

    section.openSystemCreateDialog();
    section.openDatabaseCreateDialog();
    expect(section.systemDialogVisible()).toBe(false);
    expect(section.databaseDialogVisible()).toBe(false);
  });

  it('opens relation rows in view mode even outside the section edit session', () => {
    const section = accessSection();

    section.onDatabaseTableAction({
      action: ApplicationInfrastructureTableAction.View,
      params: DATABASE,
    });

    expect(section.databaseDialogVisible()).toBe(true);
    expect(section.databaseDialogMode()).toBe('view');
    expect(section.databaseRelationForm.enabled).toBe(true);
    expect(section.databaseRelationForm.controls.database.value).toBe(DATABASE.catalogItem);
  });

  it('keeps existing relations immutable in their view dialogs', () => {
    const section = accessSection();
    detailState.informationSystemDbId.set(70);

    section.onSystemTableAction({
      action: ApplicationInfrastructureTableAction.View,
      params: SERVER,
    });
    fixture.detectChanges();

    expect(section.systemDialogMode()).toBe('view');
    expect(section.systemRelationForm.enabled).toBe(true);
    section.submitSystemRelation();
    expect(createSystemRelation).not.toHaveBeenCalled();

    section.onDatabaseTableAction({
      action: ApplicationInfrastructureTableAction.View,
      params: DATABASE,
    });
    fixture.detectChanges();

    expect(section.databaseDialogMode()).toBe('view');
    expect(section.databaseRelationForm.enabled).toBe(true);
    section.submitDatabaseRelation();
    expect(createDatabaseRelation).not.toHaveBeenCalled();
  });

  it('keeps relation mutations unavailable for an inactive application', () => {
    const section = accessSection();
    detailState.application.set({
      id: '7',
      status: ApplicationStatus.INACTIVE,
    } as never);

    section.onSystemTableAction({
      action: ApplicationInfrastructureTableAction.View,
      params: SERVER,
    });
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.directive(Editor))).toBeNull();
    expect(
      fixture.nativeElement.querySelector(
        '.application-systems-databases__observations .invai-form-static-value',
      ),
    ).not.toBeNull();
    expect(section.systemDialogMode()).toBe('view');
    expect(section.systemRelationForm.enabled).toBe(true);

    section.onDatabaseTableAction({
      action: ApplicationInfrastructureTableAction.View,
      params: DATABASE,
    });
    fixture.detectChanges();

    expect(section.databaseDialogMode()).toBe('view');
    expect(section.databaseRelationForm.enabled).toBe(true);

    section.submitSystemRelation();
    section.submitDatabaseRelation();
    expect(createSystemRelation).not.toHaveBeenCalled();
    expect(createDatabaseRelation).not.toHaveBeenCalled();
  });

  it('keeps relation dialog selection labels accessible without repeating the visible title', () => {
    const section = accessSection();
    detailState.startEditing('systems-databases');

    section.openSystemCreateDialog();
    section.onDatabaseTableAction({
      action: ApplicationInfrastructureTableAction.View,
      params: DATABASE,
    });
    fixture.detectChanges();

    for (const id of [
      'application-system-relation-selection-label',
      'application-database-relation-selection-label',
    ]) {
      const label = fixture.nativeElement.querySelector(`#${id}`) as HTMLElement | null;

      expect(label?.tagName).toBe('SPAN');
      expect(label?.classList.contains('sr-only')).toBe(true);
      expect(fixture.nativeElement.querySelector(`p#${id}`)).toBeNull();
    }
  });

  it('keeps the grouping id in system and database catalog pagination', () => {
    const section = accessSection();

    section.onSystemCatalogPageChange({
      first: 20,
      rows: 10,
      sortField: 'server.name',
      sortOrder: 1,
    });
    section.onDatabaseCatalogPageChange({
      first: 10,
      rows: 10,
      sortField: 'service',
      sortOrder: -1,
    });

    expect(getSystemsCatalog).toHaveBeenCalledWith({
      statusId: InfrastructureStatus.ACTIVE,
      unassignedToInformationSystemDbId: 70,
      page: 2,
      size: 10,
      sort: 'server.name,asc',
    });
    expect(getDatabasesCatalog).toHaveBeenCalledWith({
      statusId: InfrastructureStatus.ACTIVE,
      unassignedToInformationSystemDbId: 70,
      page: 1,
      size: 10,
      sort: 'service,desc',
    });
  });

  it('retries failed assignable catalogs with the current grouping id', () => {
    recreateWithResolvedData({
      ...resolvedData(),
      systemCatalogLoadFailed: true,
      databaseCatalogLoadFailed: true,
    });
    const section = accessSection();
    detailState.startEditing('systems-databases');

    section.openSystemCreateDialog();
    section.openDatabaseCreateDialog();

    const expectedParams = {
      statusId: InfrastructureStatus.ACTIVE,
      unassignedToInformationSystemDbId: 70,
      page: 0,
      size: 10,
      sort: undefined,
    };
    expect(getSystemsCatalog).toHaveBeenCalledWith(expectedParams);
    expect(getDatabasesCatalog).toHaveBeenCalledWith(expectedParams);
  });

  it('loads filtered catalogs after saving a section that creates its grouping', () => {
    recreateWithResolvedData({
      ...resolvedData(),
      informationSystemDbId: null,
      systemCatalogPage: null,
      databaseCatalogPage: null,
      systemDatabase: null,
    });
    const section = accessSection();
    detailState.startEditing('systems-databases');
    detailState.systemsDatabasesForm.controls.observations.setValue('<p>Noves observacions</p>');
    detailState.systemsDatabasesForm.controls.observations.markAsDirty();

    section.save();

    expect(createSystemDatabase).toHaveBeenCalledWith({
      applicationId: 7,
      observation: '<p>Noves observacions</p>',
    });
    const expectedParams = {
      statusId: InfrastructureStatus.ACTIVE,
      unassignedToInformationSystemDbId: 71,
      page: 0,
      size: 10,
      sort: undefined,
    };
    expect(clearSystemsCache).toHaveBeenCalledOnce();
    expect(clearDatabasesCache).toHaveBeenCalledOnce();
    expect(getSystemsCatalog).toHaveBeenCalledWith(expectedParams);
    expect(getDatabasesCatalog).toHaveBeenCalledWith(expectedParams);
  });

  it('creates a system relation and refreshes only its relation list and assignable catalog', () => {
    const section = accessSection();
    detailState.informationSystemDbId.set(70);
    detailState.startEditing('systems-databases');

    section.openSystemCreateDialog();
    section.systemRelationForm.controls.system.setValue(SERVER.catalogItem);
    section.submitSystemRelation();

    expect(createSystemRelation).toHaveBeenCalledWith({
      informationSystemDbId: 70,
      systemId: 5,
    });
    expect(section.systemDialogVisible()).toBe(false);
    expect(getSystemsPage).toHaveBeenCalledWith({
      informationSystemDbId: 70,
      statusId: ApplicationInfrastructureStatus.ACTIVE,
      page: 0,
      size: 10,
      sort: undefined,
    });
    expect(getDatabasesPage).not.toHaveBeenCalled();
    expect(clearSystemsCache).toHaveBeenCalledOnce();
    expect(getSystemsCatalog).toHaveBeenCalledWith({
      statusId: InfrastructureStatus.ACTIVE,
      unassignedToInformationSystemDbId: 70,
      page: 0,
      size: 10,
      sort: undefined,
    });
    expect(clearDatabasesCache).not.toHaveBeenCalled();
    expect(getDatabasesCatalog).not.toHaveBeenCalled();
  });

  it('deletes from the row menu and refreshes only its relation list and assignable catalog', () => {
    const section = accessSection();
    detailState.startEditing('systems-databases');

    section.onDatabaseTableAction({
      action: ApplicationInfrastructureTableAction.Delete,
      params: DATABASE,
    });
    expect(section.deleteDialogVisible()).toBe(true);

    section.confirmDelete();

    expect(deleteDatabaseRelation).toHaveBeenCalledWith(20);
    expect(section.databaseDialogVisible()).toBe(false);
    expect(getDatabasesPage).toHaveBeenCalledWith({
      informationSystemDbId: 70,
      statusId: ApplicationInfrastructureStatus.ACTIVE,
      page: 0,
      size: 10,
      sort: undefined,
    });
    expect(getSystemsPage).not.toHaveBeenCalled();
    expect(clearDatabasesCache).toHaveBeenCalledOnce();
    expect(getDatabasesCatalog).toHaveBeenCalledWith({
      statusId: InfrastructureStatus.ACTIVE,
      unassignedToInformationSystemDbId: 70,
      page: 0,
      size: 10,
      sort: undefined,
    });
    expect(clearSystemsCache).not.toHaveBeenCalled();
    expect(getSystemsCatalog).not.toHaveBeenCalled();
  });

  it('requests later server pages with the active application criteria and nested sorting', () => {
    const section = accessSection();

    section.onServersPageChange({
      first: 20,
      rows: 10,
      sortField: 'system.name',
      sortOrder: -1,
    });

    expect(getSystemsPage).toHaveBeenCalledWith({
      informationSystemDbId: 70,
      statusId: ApplicationInfrastructureStatus.ACTIVE,
      page: 2,
      size: 10,
      sort: 'system.name,desc',
    });
    expect(section.isServersLoading()).toBe(true);
    expect(section.isDatabasesLoading()).toBe(false);

    systemsRequests[0].next(page([{ ...SERVER, id: 11 }], 1));
    systemsRequests[0].complete();

    expect(section.servers()).toEqual({ items: [{ ...SERVER, id: 11 }], total: 1 });
    expect(section.isServersLoading()).toBe(false);
  });

  it('requests later database pages independently', () => {
    const section = accessSection();

    section.onDatabasesPageChange({ first: 10, rows: 10 });

    expect(getDatabasesPage).toHaveBeenCalledWith({
      informationSystemDbId: 70,
      statusId: ApplicationInfrastructureStatus.ACTIVE,
      page: 1,
      size: 10,
      sort: undefined,
    });
    expect(section.isDatabasesLoading()).toBe(true);

    databasesRequests[0].next(page([], 0));
    databasesRequests[0].complete();

    expect(section.databases()).toEqual({ items: [], total: 0 });
    expect(section.isDatabasesLoading()).toBe(false);
  });

  it('applies supported server filters and keeps them while paging', () => {
    const section = accessSection();
    section.serverFiltersForm.patchValue({
      environment: 3,
      server: 5,
      instance: 'ignored by backend',
      status: ApplicationInfrastructureStatus.INACTIVE,
    });

    section.onServerFilterSearch();
    section.onServersPageChange({ first: 10, rows: 10 });

    expect(getSystemsPage).toHaveBeenNthCalledWith(1, {
      informationSystemDbId: 70,
      statusId: ApplicationInfrastructureStatus.INACTIVE,
      systemId: 5,
      page: 0,
      size: 10,
      sort: undefined,
    });
    expect(getSystemsPage).toHaveBeenNthCalledWith(2, {
      informationSystemDbId: 70,
      statusId: ApplicationInfrastructureStatus.INACTIVE,
      systemId: 5,
      page: 1,
      size: 10,
      sort: undefined,
    });
    expect(section.serverFirst()).toBe(10);
  });

  it('applies only the supported database filters', () => {
    const section = accessSection();
    section.databaseFiltersForm.patchValue({
      environment: 3,
      database: 8,
      server: 'ignored by backend',
      status: ApplicationInfrastructureStatus.INACTIVE,
    });

    section.onDatabaseFilterSearch();

    expect(getDatabasesPage).toHaveBeenCalledWith({
      informationSystemDbId: 70,
      statusId: ApplicationInfrastructureStatus.INACTIVE,
      databaseId: 8,
      page: 0,
      size: 10,
      sort: undefined,
    });
  });

  it('omits server status for all and preserves manual columns while editing and paging', () => {
    const section = accessSection();
    const serverList = fixture.debugElement.queryAll(By.directive(ApplicationInfrastructureList))[0]
      .componentInstance as unknown as InfrastructureListAccess;

    section.serverFiltersForm.patchValue({ status: null });
    fixture.detectChanges();
    expect(serverList.appliedStatus()).toBe(ApplicationInfrastructureStatus.ACTIVE);
    expect(serverList.visibleColumns().map(({ key }) => key)).not.toContain('status');

    section.onServerFilterSearch();
    fixture.detectChanges();
    expect(getSystemsPage).toHaveBeenLastCalledWith({
      informationSystemDbId: 70,
      page: 0,
      size: 10,
      sort: undefined,
    });
    expect(serverList.appliedStatus()).toBeNull();
    expect(section.selectedServerFilters()).toBe(0);
    expect(serverList.visibleColumns().map(({ key }) => key)).toContain('status');

    serverList.selectedColumns.update((columns) => columns.filter(({ key }) => key !== 'status'));
    section.serverFiltersForm.patchValue({
      status: ApplicationInfrastructureStatus.INACTIVE,
    });
    section.onServersPageChange({ first: 10, rows: 10 });
    fixture.detectChanges();

    expect(getSystemsPage).toHaveBeenLastCalledWith({
      informationSystemDbId: 70,
      page: 1,
      size: 10,
      sort: undefined,
    });
    expect(serverList.appliedStatus()).toBeNull();
    expect(serverList.visibleColumns().map(({ key }) => key)).not.toContain('status');
  });

  it('omits database status for all and restores active on reset', () => {
    const section = accessSection();
    const databaseList = fixture.debugElement.queryAll(
      By.directive(ApplicationInfrastructureList),
    )[1].componentInstance as unknown as InfrastructureListAccess;

    section.databaseFiltersForm.patchValue({ status: null });
    section.onDatabaseFilterSearch();
    fixture.detectChanges();

    expect(getDatabasesPage).toHaveBeenLastCalledWith({
      informationSystemDbId: 70,
      page: 0,
      size: 10,
      sort: undefined,
    });
    expect(databaseList.appliedStatus()).toBeNull();
    expect(databaseList.visibleColumns().map(({ key }) => key)).toContain('status');

    section.onDatabasesPageChange({ first: 10, rows: 10 });
    expect(getDatabasesPage).toHaveBeenLastCalledWith({
      informationSystemDbId: 70,
      page: 1,
      size: 10,
      sort: undefined,
    });

    section.onDatabaseFilterReset();
    fixture.detectChanges();

    expect(section.databaseFiltersForm.getRawValue().status).toBe(
      ApplicationInfrastructureStatus.ACTIVE,
    );
    expect(databaseList.appliedStatus()).toBe(ApplicationInfrastructureStatus.ACTIVE);
    expect(databaseList.visibleColumns().map(({ key }) => key)).not.toContain('status');
    expect(getDatabasesPage).toHaveBeenLastCalledWith({
      informationSystemDbId: 70,
      statusId: ApplicationInfrastructureStatus.ACTIVE,
      page: 0,
      size: 10,
      sort: undefined,
    });
  });

  it('resets server filters to active and returns to the first page', () => {
    const section = accessSection();
    section.serverFiltersForm.patchValue({
      environment: 3,
      status: ApplicationInfrastructureStatus.INACTIVE,
    });

    section.onServerFilterReset();

    expect(section.serverFiltersForm.getRawValue()).toEqual({
      environment: null,
      server: null,
      instance: null,
      port: null,
      version: null,
      status: ApplicationInfrastructureStatus.ACTIVE,
      observations: null,
    });
    expect(section.selectedServerFilters()).toBe(1);
    expect(section.serverFirst()).toBe(0);
    expect(getSystemsPage).toHaveBeenCalledWith({
      informationSystemDbId: 70,
      statusId: ApplicationInfrastructureStatus.ACTIVE,
      page: 0,
      size: 10,
      sort: undefined,
    });
  });

  it('shows only the applied filters the back-end supports as chips, and takes one out', () => {
    const section = accessSection();
    const lists = () =>
      fixture.debugElement
        .queryAll(By.directive(ApplicationInfrastructureList))
        .map(({ nativeElement }) => nativeElement as HTMLElement);
    const chipTexts = (list: HTMLElement) =>
      Array.from(list.querySelectorAll('.active-filters__text')).map((chip) =>
        chip.textContent?.replace(/\s+/g, ' ').trim(),
      );
    expect(lists().map(chipTexts)).toEqual([['Estat: Actiu'], ['Estat: Actiu']]);

    section.serverFiltersForm.patchValue({
      environment: 3,
      server: 5,
      instance: 'ignored by backend',
      status: ApplicationInfrastructureStatus.INACTIVE,
    });
    section.onServerFilterSearch();
    section.databaseFiltersForm.patchValue({ database: 6, service: 'ignored by backend' });
    section.onDatabaseFilterSearch();
    fixture.detectChanges();

    expect(lists().map(chipTexts)).toEqual([
      ['Servidor: app01.caib.es', 'Estat: Inactiu'],
      ['Base de dades: INVAI_PRD', 'Estat: Actiu'],
    ]);
    getSystemsPage.mockClear();

    (
      lists()[0].querySelector(
        'button[aria-label="Treu el filtre Servidor: app01.caib.es"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(section.serverFiltersForm.getRawValue().server).toBeNull();
    expect(getSystemsPage).toHaveBeenCalledWith({
      informationSystemDbId: 70,
      statusId: ApplicationInfrastructureStatus.INACTIVE,
      page: 0,
      size: 10,
      sort: undefined,
    });
    expect(lists().map(chipTexts)).toEqual([
      ['Estat: Inactiu'],
      ['Base de dades: INVAI_PRD', 'Estat: Actiu'],
    ]);
  });

  it('warns about unsupported filters on change and on search without sending them', async () => {
    vi.useFakeTimers();
    const addSpy = vi.spyOn(messageService, 'add');
    const section = accessSection();

    section.serverFiltersForm.patchValue({ instance: 'jboss' });
    await vi.advanceTimersByTimeAsync(400);

    expect(addSpy).toHaveBeenCalledWith({
      severity: 'warn',
      summary: 'Atenció',
      detail: "El filtre «Instància» encara no està suportat pel servidor i no s'aplicarà.",
    });

    section.onServerFilterSearch();
    expect(addSpy).toHaveBeenLastCalledWith({
      severity: 'warn',
      summary: 'Atenció',
      detail: "Alguns filtres encara no estan suportats pel servidor i no s'aplicaran.",
    });
    expect(getSystemsPage).toHaveBeenLastCalledWith({
      informationSystemDbId: 70,
      statusId: ApplicationInfrastructureStatus.ACTIVE,
      page: 0,
      size: 10,
      sort: undefined,
    });
    vi.useRealTimers();
  });

  it('clears and reports only the table whose later request fails', () => {
    const addSpy = vi.spyOn(messageService, 'add');
    const section = accessSection();

    section.onServersPageChange({ first: 10, rows: 10 });
    systemsRequests[0].error(new Error('Request failed'));

    expect(section.servers()).toEqual({ items: [], total: 0 });
    expect(section.databases()).toEqual({ items: [DATABASE], total: 8 });
    expect(section.isServersLoading()).toBe(false);
    expect(addSpy).toHaveBeenCalledWith({
      severity: 'error',
      summary: 'Error',
      detail: "No s'han pogut carregar els servidors de l'aplicació.",
    });
  });

  it('reports independent errors provided by the resolver', () => {
    const addSpy = vi.spyOn(messageService, 'add');

    recreateWithResolvedData({
      ...resolvedData(),
      serversPage: null,
      serversLoadFailed: true,
    });

    expect(accessSection().servers()).toEqual({ items: [], total: 0 });
    expect(accessSection().databases()).toEqual({ items: [DATABASE], total: 8 });
    expect(addSpy).toHaveBeenCalledOnce();
  });

  it('accepts a missing observations aggregate without reporting a load error', () => {
    const addSpy = vi.spyOn(messageService, 'add');

    recreateWithResolvedData({
      ...resolvedData(),
      systemDatabase: null,
      systemDatabaseLoadFailed: false,
    });

    expect(detailState.systemDatabase()).toBeNull();
    expect(addSpy).not.toHaveBeenCalled();
  });

  it('exposes the status column in the database list', () => {
    const lists = fixture.debugElement.queryAll(By.directive(ApplicationInfrastructureList));
    const databaseColumns = lists[1].componentInstance.columns();

    expect(databaseColumns).toContainEqual(
      expect.objectContaining({ key: 'status', sortBy: 'deletedAt' }),
    );
  });

  it('renders documentation and switches observations between static and editable', () => {
    const documentationButton = fixture.debugElement
      .queryAll(By.directive(Button))
      .find((button) => button.componentInstance.label === 'Documentació');
    const observationsGroup = fixture.debugElement.query(
      By.css('.application-systems-databases__observations'),
    );
    const labelId = 'application-systems-databases-observations-label';

    expect(documentationButton?.componentInstance.ariaLabel).toBe(
      'Obrir la documentació de sistemes i bases de dades',
    );
    expect(fixture.debugElement.query(By.directive(Editor))).toBeNull();
    expect(
      fixture.nativeElement.querySelector(
        '.application-systems-databases__observations .invai-form-static-value',
      ),
    ).not.toBeNull();
    expect(observationsGroup.attributes['aria-labelledby']).toBe(labelId);

    detailState.startEditing('systems-databases');
    fixture.detectChanges();
    const editor = fixture.debugElement.query(By.directive(Editor));
    expect(editor).toBeTruthy();
    expect(editor.nativeElement.id).toBe('application-systems-databases-observations');

    detailState.cancelEditing('systems-databases');
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.directive(Editor))).toBeNull();
  });

  it('binds observations to the page-scoped detail form', () => {
    expect(detailState.systemsDatabasesForm.controls.observations.value).toBe('');

    detailState.systemsDatabasesForm.controls.observations.setValue('<p>Text enriquit</p>');
    fixture.detectChanges();

    const staticValue = fixture.nativeElement.querySelector(
      '.application-systems-databases__observations .invai-form-static-value',
    ) as HTMLElement;
    expect(staticValue.textContent).toContain('Text enriquit');
  });

  it('shows the size error instead of the missing-aggregate toast for long observations', () => {
    const addSpy = vi.spyOn(messageService, 'add');
    detailState.startEditing('systems-databases');
    detailState.systemsDatabasesForm.controls.observations.setValue(`<p>${'a'.repeat(4000)}</p>`);
    detailState.systemsDatabasesForm.markAsDirty();

    (fixture.componentInstance as unknown as { save(): void }).save();
    fixture.detectChanges();

    const error = fixture.nativeElement.querySelector(
      '#application-systems-databases-observations-error',
    ) as HTMLElement;
    expect(error.getAttribute('role')).toBe('alert');
    expect(error.textContent).toContain('El text supera la mida màxima permesa');
    expect(fixture.debugElement.query(By.directive(Editor)).componentInstance.invalid()).toBe(
      true,
    );
    expect(addSpy).not.toHaveBeenCalled();
  });

  it('shows a pending message when opening documentation', () => {
    const addSpy = vi.spyOn(messageService, 'add');

    accessSection().onDocumentation();

    expect(addSpy).toHaveBeenCalledWith({
      severity: 'info',
      summary: 'Informació',
      detail: 'La documentació de sistemes i bases de dades encara no està implementada.',
    });
  });

  function accessSection(): SectionAccess {
    return fixture.componentInstance as unknown as SectionAccess;
  }

  function recreateWithResolvedData(data: ApplicationSystemsDatabasesResolvedData): void {
    fixture.destroy();
    routeData[APPLICATION_SYSTEMS_DATABASES_RESOLVE_KEY] = data;
    fixture = TestBed.createComponent(ApplicationSystemsDatabasesSection);
    fixture.detectChanges();
  }
});

function resolvedData(): ApplicationSystemsDatabasesResolvedData {
  return {
    applicationId: 7,
    informationSystemDbId: 70,
    serversPage: page([SERVER], 17),
    databasesPage: page([DATABASE], 8),
    systemCatalogPage: page([]),
    databaseCatalogPage: page([]),
    systemDatabase: {
      id: 70,
      application: {
        id: 7,
        appInformationSystemDbId: 70,
        appDevelopmentId: 90,
      } as ApplicationOutput,
      observation: '',
      deletedAt: null,
    },
    serversLoadFailed: false,
    databasesLoadFailed: false,
    systemCatalogLoadFailed: false,
    databaseCatalogLoadFailed: false,
    systemDatabaseLoadFailed: false,
    filterOptions: {
      servers: [{ label: 'app01.caib.es', value: 5 }],
      databases: [{ label: 'INVAI_PRD', value: 6 }],
      environments: [{ label: 'Producció', value: 3 }],
    },
    filterOptionsLoadFailed: { servers: false, databases: false, environments: false },
  };
}

function page<TItem>(content: TItem[], totalElements = content.length): SpringPage<TItem> {
  return {
    content,
    empty: content.length === 0,
    first: true,
    last: true,
    number: 0,
    numberOfElements: content.length,
    pageable: {
      offset: 0,
      pageNumber: 0,
      pageSize: 10,
      paged: true,
      sort: { empty: true, sorted: false, unsorted: true },
      unpaged: false,
    },
    size: 10,
    sort: { empty: true, sorted: false, unsorted: true },
    totalElements,
    totalPages: Math.ceil(totalElements / 10),
  };
}
