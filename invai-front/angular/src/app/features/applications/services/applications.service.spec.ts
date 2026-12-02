import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SKIP_SERVER_ERROR_DIALOG } from '@core/interceptors/http-error-logging.interceptor';
import { ResponsibleDataChangesService } from '@features/maintenances/responsibles/services/responsible-data-changes.service';
import { Observable } from 'rxjs';

import {
  Application,
  ApplicationInput,
  ApplicationOutput,
  ApplicationStatus,
  ApplicationStatusCode,
  Dir3AuditStatus,
} from '../applications.model';
import { ApplicationsService } from './applications.service';

const APPLICATION_URL = '/invaiback/api/application';

const EXPECTED_APPLICATION: Application = {
  id: '7',
  code: 'APP-7',
  prefix: 'INV',
  name: 'Invai',
  category: 'DRASSANA',
  informationSystem: 'Instrumental',
  informationSystemDbId: 70,
  appDevelopmentId: 90,
  appSecurityId: null,
  appAccessibilityId: null,
  appDataId: null,
  appIntegrationId: null,
  appResponsibleAuthorizedId: 91,
  dir3Mismatch: false,
  incomplete: false,
  missingResponsibleTypes: true,
  missingAuthorized: false,
  missingDevelopmentFields: true,
  scope: 'Departamental',
  commission: 'Equip directiu',
  department: 'Conselleria',
  administrativeUnit: 'Direcció General',
  status: ApplicationStatus.ACTIVE,
  description: 'Aplicació interna',
  creationDate: '2026-01-02T10:30:00',
  modificationDate: '',
  withdrawalDate: '',
  categoryId: 1,
  informationSystemId: 2,
  scopeId: 3,
  commissionId: 5,
  admUnitCode: 'DG',
  departmentCode: 'GVA01',
  statusId: ApplicationStatus.ACTIVE,
  missingSystems: false,
  missingDatabases: false,
  missingAccessibilityFields: false,
  missingSecurityData: false,
  missingIntegrationData: false,
};

const APPLICATION_INPUT: ApplicationInput = {
  name: 'Invai',
  prefix: 'INV',
  code: 'APP-7',
  categoryId: 1,
  systemTypeId: 2,
  fieldId: 3,
  admUnitCode: 'DG',
  commissionId: 5,
  description: 'Aplicació interna',
  statusId: ApplicationStatus.ACTIVE,
};

const APPLICATION_OUTPUT: ApplicationOutput = {
  id: 7,
  code: 'APP-7',
  prefix: 'INV',
  name: 'Invai',
  category: { id: 1, name: 'DRASSANA', nameEs: 'ASTILLERO', deletedAt: null },
  systemType: { id: 2, name: 'Instrumental', nameEs: 'Instrumental ES', deletedAt: null },
  field: { id: 3, name: 'Departamental', nameEs: 'Departamental ES', deletedAt: null },
  admUnit: {
    code: 'DG',
    name: 'Direcció General',
    parentCode: 'GVA01',
    level: 2,
  },
  department: {
    code: 'GVA01',
    name: 'Conselleria',
    parentCode: null,
    level: 1,
  },
  csCommission: {
    id: 5,
    name: 'Equip directiu',
    nameEs: 'Equipo directivo',
    expedientNumber: 'EXP-5',
    approvalDate: '2026-07-14',
    commissionType: null,
    deletedAt: null,
  },
  description: 'Aplicació interna',
  status: ApplicationStatusCode.ACTIVE,
  expirationDate: null,
  createdAt: '2026-01-02T10:30:00',
  createdBy: null,
  updatedAt: null,
  updatedBy: null,
  loadUser: null,
  loadDate: null,
  appInformationSystemDbId: 70,
  appDevelopmentId: 90,
  appResponsibleAuthorizedId: 91,
  incomplete: false,
  missingResponsibleTypes: true,
  missingAuthorized: false,
  missingDevelopmentFields: true,
  missingSystems: false,
  missingDatabases: false,
  missingAccessibilityFields: false,
  missingSecurityData: false,
  missingIntegrationData: false,
};

const OTHER_APPLICATION_OUTPUT: ApplicationOutput = {
  ...APPLICATION_OUTPUT,
  id: 8,
  code: 'APP-8',
  name: 'Invai admin',
};

describe('ApplicationsService', () => {
  let service: ApplicationsService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LOCALE_ID, useValue: 'ca' },
      ],
    });

    service = TestBed.inject(ApplicationsService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('loads and adapts applications for the table', () => {
    const result = vi.fn();

    service.getAll().subscribe(result);

    const request = httpTesting.expectOne(APPLICATION_URL);
    expect(request.request.method).toBe('GET');
    flushApplications(request);

    expect(result).toHaveBeenCalledWith([EXPECTED_APPLICATION]);
  });

  it('loads the applications of an administrative unit with the list filters, uncached', () => {
    const result = vi.fn();
    const params = { page: 1, size: 10, statusId: ApplicationStatus.ACTIVE, applicationName: 'inv' };

    for (let call = 0; call < 2; call++) {
      service.getAdministrativeUnitPage('A04019281', params).subscribe(result);
      const request = httpTesting.expectOne(
        (req) => req.url === '/invaiback/api/adm-unit/A04019281/applications',
      );
      expect(request.request.params.get('page')).toBe('1');
      expect(request.request.params.get('statusId')).toBe(String(ApplicationStatus.ACTIVE));
      expect(request.request.params.get('applicationName')).toBe('inv');
      expect(request.request.params.has('admUnitCode')).toBe(false);
      flushApplications(request);
    }

    expect(result).toHaveBeenLastCalledWith(
      expect.objectContaining({ content: [EXPECTED_APPLICATION] }),
    );
  });

  it('maps API status codes and missing application statuses to their numeric ids', () => {
    expect(
      service.toApplication({
        ...APPLICATION_OUTPUT,
        status: ApplicationStatusCode.INACTIVE,
      }),
    ).toEqual(
      expect.objectContaining({
        status: ApplicationStatus.INACTIVE,
        statusId: ApplicationStatus.INACTIVE,
      }),
    );
    expect(service.toApplication({ ...APPLICATION_OUTPUT, status: null })).toEqual(
      expect.objectContaining({
        status: null,
        statusId: undefined,
      }),
    );
  });

  it('maps the backend aggregate identifiers to the application model', () => {
    expect(service.toApplication(APPLICATION_OUTPUT)).toEqual(
      expect.objectContaining({
        informationSystemDbId: 70,
        appDevelopmentId: 90,
        missingResponsibleTypes: true,
        missingAuthorized: false,
        missingDevelopmentFields: true,
      }),
    );
  });

  it('maps the persisted DIR3 mismatch flag, defaulting to false when the backend omits it', () => {
    expect(service.toApplication({ ...APPLICATION_OUTPUT, dir3Mismatch: true }).dir3Mismatch).toBe(
      true,
    );
    expect(service.toApplication({ ...APPLICATION_OUTPUT, dir3Mismatch: false }).dir3Mismatch).toBe(
      false,
    );
    expect(service.toApplication(APPLICATION_OUTPUT).dir3Mismatch).toBe(false);
  });

  it('maps the data anchor identifier, defaulting to null when the backend omits it', () => {
    expect(service.toApplication({ ...APPLICATION_OUTPUT, appDataId: 44 }).appDataId).toBe(44);
    expect(service.toApplication({ ...APPLICATION_OUTPUT, appDataId: null }).appDataId).toBeNull();
    expect(service.toApplication(APPLICATION_OUTPUT).appDataId).toBeNull();
  });

  it('maps the integration anchor identifier and flag, defaulting to null when omitted', () => {
    const mapped = service.toApplication({
      ...APPLICATION_OUTPUT,
      appIntegrationId: 13,
      missingIntegrationData: true,
    });
    expect(mapped.appIntegrationId).toBe(13);
    expect(mapped.missingIntegrationData).toBe(true);
    expect(service.toApplication(APPLICATION_OUTPUT).appIntegrationId).toBeNull();
    expect(
      service.toApplication({ ...APPLICATION_OUTPUT, missingIntegrationData: undefined as never })
        .missingIntegrationData,
    ).toBeNull();
  });

  it('maps catalog display names from nameEs for the Spanish locale', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LOCALE_ID, useValue: 'es' },
      ],
    });
    service = TestBed.inject(ApplicationsService);
    httpTesting = TestBed.inject(HttpTestingController);

    expect(service.toApplication(APPLICATION_OUTPUT)).toEqual(
      expect.objectContaining({
        category: 'ASTILLERO',
        informationSystem: 'Instrumental ES',
        scope: 'Departamental ES',
        commission: 'Equipo directivo',
        department: 'Conselleria',
        administrativeUnit: 'Direcció General',
      }),
    );
  });

  it('shares and reuses the cached applications request', () => {
    const firstResult = vi.fn();
    const secondResult = vi.fn();
    const cachedResult = vi.fn();

    service.getAll().subscribe(firstResult);
    service.getAll().subscribe(secondResult);

    const request = httpTesting.expectOne(APPLICATION_URL);
    flushApplications(request);

    expect(firstResult).toHaveBeenCalledWith([EXPECTED_APPLICATION]);
    expect(secondResult).toHaveBeenCalledWith([EXPECTED_APPLICATION]);

    service.getAll().subscribe(cachedResult);

    httpTesting.expectNone(APPLICATION_URL);
    expect(cachedResult).toHaveBeenCalledWith([EXPECTED_APPLICATION]);
  });

  it('keeps cached application pages separated by criteria', () => {
    const activeResult = vi.fn();
    const inactiveResult = vi.fn();

    service
      .getPage({ page: 0, size: 10, statusId: ApplicationStatus.ACTIVE })
      .subscribe(activeResult);
    service
      .getPage({ page: 0, size: 10, statusId: ApplicationStatus.INACTIVE })
      .subscribe(inactiveResult);

    const requests = httpTesting.match(
      (request) => request.method === 'GET' && request.url === APPLICATION_URL,
    );
    expect(requests).toHaveLength(2);
    expect(requests.map((request) => request.request.params.get('statusId')).sort()).toEqual([
      '1',
      '2',
    ]);
    requests.forEach(flushApplications);

    expect(activeResult).toHaveBeenCalledOnce();
    expect(inactiveResult).toHaveBeenCalledOnce();
  });

  it('keeps cached application pages separated by responsible and infrastructure ids', () => {
    service.getPage({ page: 0, size: 10, responsibleId: 11, serverId: 5 }).subscribe();
    service.getPage({ page: 0, size: 10, responsibleId: 12, serverId: 7 }).subscribe();

    const requests = httpTesting.match(
      (request) => request.method === 'GET' && request.url === APPLICATION_URL,
    );
    expect(requests).toHaveLength(2);
    expect(
      requests.map((request) => ({
        responsibleId: request.request.params.get('responsibleId'),
        serverId: request.request.params.get('serverId'),
      })),
    ).toEqual([
      { responsibleId: '11', serverId: '5' },
      { responsibleId: '12', serverId: '7' },
    ]);
    requests.forEach(flushApplications);
  });

  it('does not cache quick searches', () => {
    service.getPage({ page: 0, size: 10, quickSearch: ' inv ' }).subscribe();
    service.getPage({ page: 0, size: 10, quickSearch: ' inv ' }).subscribe();

    const requests = httpTesting.match(
      (request) =>
        request.method === 'GET' &&
        request.url === APPLICATION_URL &&
        request.params.get('quickSearch') === 'inv',
    );
    expect(requests).toHaveLength(2);
    requests.forEach(flushApplications);
  });

  it('retries the applications request after a failed load', () => {
    const errorResult = vi.fn();
    const retryResult = vi.fn();

    service.getAll().subscribe({ error: errorResult });

    const failedRequest = httpTesting.expectOne(APPLICATION_URL);
    failedRequest.flush('Request failed', {
      status: 500,
      statusText: 'Server Error',
    });

    expect(errorResult).toHaveBeenCalledOnce();

    service.getAll().subscribe(retryResult);

    const retryRequest = httpTesting.expectOne(APPLICATION_URL);
    flushApplications(retryRequest);

    expect(retryResult).toHaveBeenCalledWith([EXPECTED_APPLICATION]);
  });

  it('clears the cached applications and details', () => {
    const firstApplicationsResult = vi.fn();
    const refreshedApplicationsResult = vi.fn();
    const firstDetailResult = vi.fn();
    const refreshedDetailResult = vi.fn();

    service.getAll().subscribe(firstApplicationsResult);
    flushApplications(httpTesting.expectOne(APPLICATION_URL));
    service.getById(7).subscribe(firstDetailResult);
    httpTesting.expectOne(`${APPLICATION_URL}/7`).flush(APPLICATION_OUTPUT);

    service.clearCache();

    service.getAll().subscribe(refreshedApplicationsResult);
    flushApplications(httpTesting.expectOne(APPLICATION_URL));
    service.getById(7).subscribe(refreshedDetailResult);
    httpTesting.expectOne(`${APPLICATION_URL}/7`).flush(APPLICATION_OUTPUT);

    expect(firstApplicationsResult).toHaveBeenCalledWith([EXPECTED_APPLICATION]);
    expect(refreshedApplicationsResult).toHaveBeenCalledWith([EXPECTED_APPLICATION]);
    expect(firstDetailResult).toHaveBeenCalledWith(APPLICATION_OUTPUT);
    expect(refreshedDetailResult).toHaveBeenCalledWith(APPLICATION_OUTPUT);
  });

  it('loads paged application DTOs with filter and pagination params', () => {
    const result = vi.fn();

    service
      .getPage({
        page: 1,
        size: 20,
        sort: ['name,asc', 'id,desc'],
        prefix: 'INV',
        applicationName: 'Invai',
        categoryId: 1,
        systemTypeId: 2,
        fieldId: 3,
        commissionId: 5,
        admUnitCode: 'DG',
        statusId: ApplicationStatus.ACTIVE,
        description: 'interna',
        quickSearch: 'inv',
        responsibleId: 11,
        databaseId: 8,
        serverId: 5,
        environmentId: 3,
      })
      .subscribe(result);

    const request = httpTesting.expectOne(
      (req) =>
        req.method === 'GET' &&
        req.url === APPLICATION_URL &&
        req.params.get('page') === '1' &&
        req.params.get('size') === '20' &&
        req.params.getAll('sort')?.join('|') === 'name,asc|id,desc' &&
        req.params.get('prefix') === 'INV' &&
        req.params.get('applicationName') === 'Invai' &&
        req.params.get('categoryId') === '1' &&
        req.params.get('systemTypeId') === '2' &&
        req.params.get('fieldId') === '3' &&
        req.params.get('commissionId') === '5' &&
        req.params.get('admUnitCode') === 'DG' &&
        req.params.get('statusId') === '1' &&
        req.params.get('description') === 'interna' &&
        req.params.get('quickSearch') === 'inv' &&
        req.params.get('responsibleId') === '11' &&
        req.params.get('databaseId') === '8' &&
        req.params.get('serverId') === '5' &&
        req.params.get('environmentId') === '3',
    );

    request.flush(page([APPLICATION_OUTPUT]));

    expect(result).toHaveBeenCalledWith(
      expect.objectContaining({
        content: [EXPECTED_APPLICATION],
      }),
    );
  });

  it('loads an application DTO by id', () => {
    const result = vi.fn();

    service.getById(7).subscribe(result);

    const request = httpTesting.expectOne(`${APPLICATION_URL}/7`);
    expect(request.request.method).toBe('GET');
    request.flush(APPLICATION_OUTPUT);

    expect(result).toHaveBeenCalledWith(APPLICATION_OUTPUT);
  });

  it('loads fresh backend indicators on explicit refresh and caches them', () => {
    service.getById(7).subscribe();
    httpTesting.expectOne(`${APPLICATION_URL}/7`).flush(APPLICATION_OUTPUT);

    const result = vi.fn();
    service.refreshById(7).subscribe(result);
    const updated = { ...APPLICATION_OUTPUT, incomplete: true, missingSecurityData: true };
    httpTesting.expectOne(`${APPLICATION_URL}/7`).flush(updated);

    expect(result).toHaveBeenCalledWith(updated);
    service.getById(7).subscribe(result);
    httpTesting.expectNone(`${APPLICATION_URL}/7`);
    expect(result).toHaveBeenCalledTimes(2);
    expect(result).toHaveBeenLastCalledWith(updated);
  });

  it('invalidates application pages and details after responsible assignments change', () => {
    service.getById(7).subscribe();
    httpTesting.expectOne(`${APPLICATION_URL}/7`).flush(APPLICATION_OUTPUT);
    service.getPage({ incomplete: true }).subscribe();
    httpTesting.expectOne((request) => request.params.get('incomplete') === 'true')
      .flush(page([APPLICATION_OUTPUT]));

    TestBed.inject(ResponsibleDataChangesService).assignmentsChanged();

    service.getById(7).subscribe();
    httpTesting.expectOne(`${APPLICATION_URL}/7`).flush(APPLICATION_OUTPUT);
    service.getPage({ incomplete: true }).subscribe();
    httpTesting.expectOne((request) => request.params.get('incomplete') === 'true')
      .flush(page([]));
  });

  it('launches the background DIR3 audit without invalidating any cache', () => {
    const changes = TestBed.inject(ResponsibleDataChangesService);
    const assignmentsChanged = vi.spyOn(changes, 'assignmentsChanged');
    const result = vi.fn();
    const status = dir3AuditStatus({ state: 'RUNNING' });

    service.getAll().subscribe();
    flushApplications(httpTesting.expectOne(APPLICATION_URL));

    service.startDir3Audit().subscribe(result);
    const request = httpTesting.expectOne(`${APPLICATION_URL}/dir3/check-all`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({});
    request.flush(status, { status: 202, statusText: 'Accepted' });

    expect(result).toHaveBeenCalledWith(status);
    expect(assignmentsChanged).not.toHaveBeenCalled();
    service.getAll().subscribe();
    httpTesting.expectNone(APPLICATION_URL);
  });

  it('reads the DIR3 audit status without opening the server error dialog', () => {
    const result = vi.fn();
    const status = dir3AuditStatus({ state: 'COMPLETED' });

    service.getDir3AuditStatus().subscribe(result);
    const request = httpTesting.expectOne(`${APPLICATION_URL}/dir3/check-all/status`);
    expect(request.request.method).toBe('GET');
    expect(request.request.context.get(SKIP_SERVER_ERROR_DIALOG)).toBe(true);
    request.flush(status);

    expect(result).toHaveBeenCalledWith(status);
  });

  it('polls a running DIR3 audit until it ends and then invalidates the caches once', () => {
    vi.useFakeTimers();
    const changes = TestBed.inject(ResponsibleDataChangesService);
    const assignmentsChanged = vi.spyOn(changes, 'assignmentsChanged');
    const states = vi.fn();
    const complete = vi.fn();

    service
      .watchDir3Audit(dir3AuditStatus({ state: 'RUNNING' }), 1000)
      .subscribe({ next: (status) => states(status.state), complete });
    expect(states).toHaveBeenCalledWith('RUNNING');
    httpTesting.expectNone(`${APPLICATION_URL}/dir3/check-all/status`);

    vi.advanceTimersByTime(1000);
    httpTesting
      .expectOne(`${APPLICATION_URL}/dir3/check-all/status`)
      .flush(dir3AuditStatus({ state: 'RUNNING', processedApplications: 1 }));
    expect(assignmentsChanged).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    httpTesting
      .expectOne(`${APPLICATION_URL}/dir3/check-all/status`)
      .flush(dir3AuditStatus({ state: 'COMPLETED', processedApplications: 2 }));

    expect(states.mock.calls.map(([state]) => state)).toEqual(['RUNNING', 'RUNNING', 'COMPLETED']);
    expect(complete).toHaveBeenCalledOnce();
    expect(assignmentsChanged).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(5000);
    httpTesting.expectNone(`${APPLICATION_URL}/dir3/check-all/status`);
    vi.useRealTimers();
  });

  it('does not poll nor invalidate caches for an audit that is not running', () => {
    vi.useFakeTimers();
    const changes = TestBed.inject(ResponsibleDataChangesService);
    const assignmentsChanged = vi.spyOn(changes, 'assignmentsChanged');
    const result = vi.fn();
    const status = dir3AuditStatus({ state: 'COMPLETED' });

    service.watchDir3Audit(status, 1000).subscribe(result);
    vi.advanceTimersByTime(5000);

    expect(result).toHaveBeenCalledExactlyOnceWith(status);
    httpTesting.expectNone(`${APPLICATION_URL}/dir3/check-all/status`);
    expect(assignmentsChanged).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('stops polling the DIR3 audit when its status cannot be read', () => {
    vi.useFakeTimers();
    const changes = TestBed.inject(ResponsibleDataChangesService);
    const assignmentsChanged = vi.spyOn(changes, 'assignmentsChanged');
    const error = vi.fn();

    service.watchDir3Audit(dir3AuditStatus({ state: 'RUNNING' }), 1000).subscribe({ error });
    vi.advanceTimersByTime(1000);
    httpTesting.expectOne(`${APPLICATION_URL}/dir3/check-all/status`).flush('Request failed', {
      status: 500,
      statusText: 'Server Error',
    });

    expect(error).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(5000);
    httpTesting.expectNone(`${APPLICATION_URL}/dir3/check-all/status`);
    expect(assignmentsChanged).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('checks DIR3 for one application and invalidates its cached detail on success', () => {
    const changes = TestBed.inject(ResponsibleDataChangesService);
    const assignmentsChanged = vi.spyOn(changes, 'assignmentsChanged');
    const result = vi.fn();
    const outcome = { id: 1, name: 'Invai', dir3Mismatch: false };

    service.getById(1).subscribe();
    httpTesting.expectOne(`${APPLICATION_URL}/1`).flush(APPLICATION_OUTPUT);

    service.checkDir3Mismatch(1).subscribe(result);
    const request = httpTesting.expectOne(`${APPLICATION_URL}/dir3/check/1`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({});
    request.flush(outcome);

    expect(result).toHaveBeenCalledWith(outcome);
    expect(assignmentsChanged).toHaveBeenCalledOnce();
    service.getById(1).subscribe();
    httpTesting.expectOne(`${APPLICATION_URL}/1`).flush(APPLICATION_OUTPUT);
  });

  it('keeps cached application details when the single DIR3 check fails', () => {
    const changes = TestBed.inject(ResponsibleDataChangesService);
    const assignmentsChanged = vi.spyOn(changes, 'assignmentsChanged');

    service.getById(1).subscribe();
    httpTesting.expectOne(`${APPLICATION_URL}/1`).flush(APPLICATION_OUTPUT);
    service.checkDir3Mismatch(1).subscribe({ error: () => undefined });
    httpTesting.expectOne(`${APPLICATION_URL}/dir3/check/1`).flush('Soffid unavailable', {
      status: 500,
      statusText: 'Server Error',
    });

    expect(assignmentsChanged).not.toHaveBeenCalled();
    service.getById(1).subscribe();
    httpTesting.expectNone(`${APPLICATION_URL}/1`);
  });

  it('separates incomplete, complete and unfiltered pages in the cache', () => {
    for (const incomplete of [undefined, true, false]) {
      service.getPage({ page: 2, size: 10, incomplete }).subscribe();
      const request = httpTesting.expectOne((request) =>
        request.url === APPLICATION_URL
        && request.params.get('incomplete') === (incomplete === undefined ? null : String(incomplete)));
      expect(request.request.params.get('page')).toBe('2');
      request.flush(page([APPLICATION_OUTPUT]));
    }

    for (const incomplete of [undefined, true, false]) {
      service.getPage({ page: 2, size: 10, incomplete }).subscribe();
    }
    httpTesting.expectNone((request) => request.url === APPLICATION_URL);
  });

  it('preserves unknown section flags and the aggregate supplied by the list endpoint', () => {
    expect(service.toApplication({
      ...APPLICATION_OUTPUT,
      incomplete: true,
      missingResponsibleTypes: null,
      missingAuthorized: null,
      missingDevelopmentFields: null,
      missingSystems: null,
      missingDatabases: null,
      missingAccessibilityFields: null,
      missingSecurityData: null,
      missingIntegrationData: null,
    })).toEqual(expect.objectContaining({
      incomplete: true,
      missingResponsibleTypes: null,
      missingAuthorized: null,
      missingDevelopmentFields: null,
      missingSystems: null,
      missingDatabases: null,
      missingAccessibilityFields: null,
      missingSecurityData: null,
      missingIntegrationData: null,
    }));
  });

  it('loads each requested application id', () => {
    const firstResult = vi.fn();
    const secondResult = vi.fn();

    service.getById(7).subscribe(firstResult);
    service.getById(8).subscribe(secondResult);

    httpTesting.expectOne(`${APPLICATION_URL}/7`).flush(APPLICATION_OUTPUT);
    httpTesting.expectOne(`${APPLICATION_URL}/8`).flush(OTHER_APPLICATION_OUTPUT);

    expect(firstResult).toHaveBeenCalledWith(APPLICATION_OUTPUT);
    expect(secondResult).toHaveBeenCalledWith(OTHER_APPLICATION_OUTPUT);
  });

  it('retries the application detail request after a failed load', () => {
    const errorResult = vi.fn();
    const retryResult = vi.fn();

    service.getById(7).subscribe({ error: errorResult });

    const failedRequest = httpTesting.expectOne(`${APPLICATION_URL}/7`);
    failedRequest.flush('Request failed', {
      status: 500,
      statusText: 'Server Error',
    });

    expect(errorResult).toHaveBeenCalledOnce();

    service.getById(7).subscribe(retryResult);

    const retryRequest = httpTesting.expectOne(`${APPLICATION_URL}/7`);
    retryRequest.flush(APPLICATION_OUTPUT);

    expect(retryResult).toHaveBeenCalledWith(APPLICATION_OUTPUT);
  });

  it('creates an application with reference ids and clears the table cache', () => {
    const cachedResult = vi.fn();
    const createResult = vi.fn();
    const refreshedResult = vi.fn();

    service.getAll().subscribe(cachedResult);
    flushApplications(httpTesting.expectOne(APPLICATION_URL));

    service.create(APPLICATION_INPUT).subscribe(createResult);

    const createRequest = httpTesting.expectOne(APPLICATION_URL);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(APPLICATION_INPUT);
    createRequest.flush(APPLICATION_OUTPUT);

    service.getAll().subscribe(refreshedResult);
    flushApplications(httpTesting.expectOne(APPLICATION_URL));

    expect(createResult).toHaveBeenCalledWith(APPLICATION_OUTPUT);
    expect(refreshedResult).toHaveBeenCalledWith([EXPECTED_APPLICATION]);
  });

  it('updates an application with reference ids and clears the table cache', () => {
    const cachedResult = vi.fn();
    const updateResult = vi.fn();
    const refreshedResult = vi.fn();

    service.getAll().subscribe(cachedResult);
    flushApplications(httpTesting.expectOne(APPLICATION_URL));

    service.update(7, APPLICATION_INPUT).subscribe(updateResult);

    const updateRequest = httpTesting.expectOne(`${APPLICATION_URL}/7`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual(APPLICATION_INPUT);
    updateRequest.flush(APPLICATION_OUTPUT);

    service.getAll().subscribe(refreshedResult);
    flushApplications(httpTesting.expectOne(APPLICATION_URL));

    expect(updateResult).toHaveBeenCalledWith(APPLICATION_OUTPUT);
    expect(refreshedResult).toHaveBeenCalledWith([EXPECTED_APPLICATION]);
  });

  it('deletes an application and clears the table cache', () => {
    const cachedResult = vi.fn();
    const deleteResult = vi.fn();
    const refreshedResult = vi.fn();

    service.getAll().subscribe(cachedResult);
    flushApplications(httpTesting.expectOne(APPLICATION_URL));

    service.delete(7).subscribe(deleteResult);

    const deleteRequest = httpTesting.expectOne(`${APPLICATION_URL}/7`);
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);

    service.getAll().subscribe(refreshedResult);
    flushApplications(httpTesting.expectOne(APPLICATION_URL));

    expect(deleteResult).toHaveBeenCalledWith(null);
    expect(refreshedResult).toHaveBeenCalledWith([EXPECTED_APPLICATION]);
  });

  it('loads fresh application details after successful mutations', () => {
    const cachedResult = vi.fn();
    const createResult = vi.fn();
    const afterCreateResult = vi.fn();
    const updateResult = vi.fn();
    const afterUpdateResult = vi.fn();
    const deleteResult = vi.fn();
    const afterDeleteResult = vi.fn();

    service.getById(7).subscribe(cachedResult);
    httpTesting.expectOne(`${APPLICATION_URL}/7`).flush(APPLICATION_OUTPUT);

    service.create(APPLICATION_INPUT).subscribe(createResult);
    httpTesting.expectOne(APPLICATION_URL).flush(APPLICATION_OUTPUT);

    service.getById(7).subscribe(afterCreateResult);
    httpTesting.expectOne(`${APPLICATION_URL}/7`).flush(APPLICATION_OUTPUT);

    service.update(7, APPLICATION_INPUT).subscribe(updateResult);
    httpTesting
      .expectOne((request) => request.method === 'PUT' && request.url === `${APPLICATION_URL}/7`)
      .flush(APPLICATION_OUTPUT);

    service.getById(7).subscribe(afterUpdateResult);
    httpTesting.expectOne(`${APPLICATION_URL}/7`).flush(APPLICATION_OUTPUT);

    service.delete(7).subscribe(deleteResult);
    httpTesting
      .expectOne((request) => request.method === 'DELETE' && request.url === `${APPLICATION_URL}/7`)
      .flush(null);

    service.getById(7).subscribe(afterDeleteResult);
    httpTesting.expectOne(`${APPLICATION_URL}/7`).flush(APPLICATION_OUTPUT);

    expect(cachedResult).toHaveBeenCalledWith(APPLICATION_OUTPUT);
    expect(createResult).toHaveBeenCalledWith(APPLICATION_OUTPUT);
    expect(afterCreateResult).toHaveBeenCalledWith(APPLICATION_OUTPUT);
    expect(updateResult).toHaveBeenCalledWith(APPLICATION_OUTPUT);
    expect(afterUpdateResult).toHaveBeenCalledWith(APPLICATION_OUTPUT);
    expect(deleteResult).toHaveBeenCalledWith(null);
    expect(afterDeleteResult).toHaveBeenCalledWith(APPLICATION_OUTPUT);
  });

  it.each(['create', 'update', 'delete', 'reactivate'] as const)(
    'preserves detail after failed %s and invalidates only on success',
    (operation) => {
      service.getById(7).subscribe();
      httpTesting.expectOne(`${APPLICATION_URL}/7`).flush(APPLICATION_OUTPUT);
      const send = (): Observable<unknown> => {
        switch (operation) {
          case 'create': return service.create(APPLICATION_INPUT);
          case 'update': return service.update(7, APPLICATION_INPUT);
          case 'delete': return service.delete(7);
          case 'reactivate': return service.reactivate(7);
        }
      };
      send().subscribe({ error: () => undefined });
      httpTesting.expectOne((request) => request.method !== 'GET')
        .flush('failed', { status: 500, statusText: 'Error' });
      const cached = vi.fn();
      service.getById(7).subscribe(cached);
      httpTesting.expectNone((request) => request.method === 'GET');
      expect(cached).toHaveBeenCalledWith(APPLICATION_OUTPUT);
      send().subscribe();
      const pending = httpTesting.expectOne((request) => request.method !== 'GET');
      service.getById(7).subscribe();
      httpTesting.expectNone((request) => request.method === 'GET');
      pending.flush(APPLICATION_OUTPUT);
      service.getById(7).subscribe();
      httpTesting.expectOne(`${APPLICATION_URL}/7`).flush(APPLICATION_OUTPUT);
    },
  );
});

function flushApplications(request: TestRequest): void {
  request.flush(page([APPLICATION_OUTPUT]));
}

function dir3AuditStatus(overrides: Partial<Dir3AuditStatus>): Dir3AuditStatus {
  return {
    state: 'IDLE',
    startedBy: 'admin',
    startedAt: '2026-10-08T08:00:00',
    finishedAt: null,
    totalApplications: 2,
    processedApplications: 0,
    mismatchedApplications: [],
    failureReason: null,
    failedApplicationIds: [],
    ...overrides,
  };
}

function page<T>(content: T[]): Record<string, unknown> {
  return {
    content,
    empty: false,
    first: true,
    last: true,
    number: 0,
    numberOfElements: content.length,
    pageable: {
      offset: 0,
      pageNumber: 0,
      pageSize: 10,
      paged: true,
      sort: { empty: false, sorted: true, unsorted: false },
      unpaged: false,
    },
    size: 10,
    sort: { empty: false, sorted: true, unsorted: false },
    totalElements: content.length,
    totalPages: 1,
  };
}
