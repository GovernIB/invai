import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SoftDeleteStatus } from '@models/soft-delete-status.model';

import { SystemTypesService } from './system-types.service';

const SYSTEM_TYPES_URL = '/invaiback/api/system-type';

describe('SystemTypesService', () => {
  let service: SystemTypesService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(SystemTypesService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('loads system types with pagination params', () => {
    const result = vi.fn();

    service.getAll({ page: 3, size: 15, sort: ['name,asc', 'id,desc'] }).subscribe(result);

    const request = httpTesting.expectOne(
      (req) =>
        req.method === 'GET' &&
        req.url === SYSTEM_TYPES_URL &&
        req.params.get('page') === '3' &&
        req.params.get('size') === '15' &&
        req.params.getAll('sort')?.join('|') === 'name,asc|id,desc',
    );

    request.flush(page([{ id: 1, name: 'Instrumental' }]));

    expect(result).toHaveBeenCalledWith(
      expect.objectContaining({
        content: [{ id: 1, name: 'Instrumental' }],
      }),
    );
  });

  it('shares and reuses cached system type pages by params', () => {
    const firstResult = vi.fn();
    const secondResult = vi.fn();
    const cachedResult = vi.fn();

    service.getAll({ page: 3, size: 15, sort: ['name,asc', 'id,desc'] }).subscribe(firstResult);
    service.getAll({ page: 3, size: 15, sort: ['name,asc', 'id,desc'] }).subscribe(secondResult);

    httpTesting
      .expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === SYSTEM_TYPES_URL &&
          req.params.get('page') === '3',
      )
      .flush(page([{ id: 1, name: 'Instrumental' }]));

    service.getAll({ page: 3, size: 15, sort: ['name,asc', 'id,desc'] }).subscribe(cachedResult);

    httpTesting.expectNone(SYSTEM_TYPES_URL);
    expect(firstResult).toHaveBeenCalledWith(expect.objectContaining({ totalElements: 1 }));
    expect(secondResult).toHaveBeenCalledWith(expect.objectContaining({ totalElements: 1 }));
    expect(cachedResult).toHaveBeenCalledWith(expect.objectContaining({ totalElements: 1 }));
  });

  it('keeps system type cache entries separated by params', () => {
    const firstResult = vi.fn();
    const secondResult = vi.fn();

    service.getAll({ page: 0, size: 10, sort: 'name,asc' }).subscribe(firstResult);
    httpTesting
      .expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === SYSTEM_TYPES_URL &&
          req.params.get('page') === '0',
      )
      .flush(page([{ id: 1, name: 'Instrumental' }]));

    service.getAll({ page: 1, size: 10, sort: 'name,asc' }).subscribe(secondResult);
    httpTesting
      .expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === SYSTEM_TYPES_URL &&
          req.params.get('page') === '1',
      )
      .flush(page([{ id: 2, name: 'Corporatiu' }]));

    expect(firstResult).toHaveBeenCalledWith(
      expect.objectContaining({ content: [{ id: 1, name: 'Instrumental' }] }),
    );
    expect(secondResult).toHaveBeenCalledWith(
      expect.objectContaining({ content: [{ id: 2, name: 'Corporatiu' }] }),
    );
  });

  it('sends the filters, the status and the quick search as the back-end criteria', () => {
    service
      .getAll({
        page: 0,
        size: 10,
        name: 'Web',
        nameEs: 'Web ES',
        statusId: SoftDeleteStatus.INACTIVE,
        search: ' port ',
      })
      .subscribe();

    const request = httpTesting.expectOne((req) => req.url === SYSTEM_TYPES_URL);
    const params = request.request.params;
    expect(params.get('name')).toBe('Web');
    expect(params.get('nameEs')).toBe('Web ES');
    expect(params.get('statusId')).toBe('2');
    expect(params.get('search')).toBe('port');
    expect(params.has('quickSearch')).toBe(false);
    request.flush(page([]));
  });

  it('keeps the active and the inactive system type pages apart in the cache', () => {
    const inactiveResult = vi.fn();

    service.getAll({ page: 0, size: 10, statusId: SoftDeleteStatus.ACTIVE }).subscribe();
    httpTesting
      .expectOne((req) => req.url === SYSTEM_TYPES_URL && req.params.get('statusId') === '1')
      .flush(page([{ id: 1, name: 'Web' }]));

    service
      .getAll({ page: 0, size: 10, statusId: SoftDeleteStatus.INACTIVE })
      .subscribe(inactiveResult);
    httpTesting
      .expectOne((req) => req.url === SYSTEM_TYPES_URL && req.params.get('statusId') === '2')
      .flush(page([{ id: 2, name: 'Antic' }]));

    expect(inactiveResult).toHaveBeenCalledWith(
      expect.objectContaining({ content: [{ id: 2, name: 'Antic' }] }),
    );
  });

  it('does not cache quick searches', () => {
    service.getAll({ page: 0, size: 10, search: 'port' }).subscribe();
    service.getAll({ page: 0, size: 10, search: 'port' }).subscribe();

    const requests = httpTesting.match((req) => req.url === SYSTEM_TYPES_URL);
    expect(requests).toHaveLength(2);
    requests.forEach((request) => request.flush(page([])));
  });

  it('retries loading system types after a failed cached request', () => {
    const errorResult = vi.fn();
    const retryResult = vi.fn();

    service.getAll({ page: 0 }).subscribe({ error: errorResult });
    httpTesting
      .expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === SYSTEM_TYPES_URL &&
          req.params.get('page') === '0',
      )
      .flush('Request failed', {
        status: 500,
        statusText: 'Server Error',
      });

    service.getAll({ page: 0 }).subscribe(retryResult);
    httpTesting
      .expectOne(
        (req) =>
          req.method === 'GET' &&
          req.url === SYSTEM_TYPES_URL &&
          req.params.get('page') === '0',
      )
      .flush(page([{ id: 1, name: 'Instrumental' }]));

    expect(errorResult).toHaveBeenCalledOnce();
    expect(retryResult).toHaveBeenCalledWith(expect.objectContaining({ totalElements: 1 }));
  });

  it('loads a system type by id', () => {
    const result = vi.fn();

    service.getById(7).subscribe(result);

    const request = httpTesting.expectOne(`${SYSTEM_TYPES_URL}/7`);
    expect(request.request.method).toBe('GET');
    request.flush({ id: 7, name: 'Instrumental' });

    expect(result).toHaveBeenCalledWith({ id: 7, name: 'Instrumental' });
  });

  it('creates a system type', () => {
    const result = vi.fn();

    service.create({ name: 'Instrumental', nameEs: 'Instrumental ES' }).subscribe(result);

    const request = httpTesting.expectOne(SYSTEM_TYPES_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ name: 'Instrumental', nameEs: 'Instrumental ES' });
    request.flush({ id: 9, name: 'Instrumental', nameEs: 'Instrumental ES' });

    expect(result).toHaveBeenCalledWith({
      id: 9,
      name: 'Instrumental',
      nameEs: 'Instrumental ES',
    });
  });

  it('clears cached system types after creating one', () => {
    const refreshedResult = vi.fn();

    service.getAll().subscribe();
    httpTesting.expectOne(SYSTEM_TYPES_URL).flush(page([{ id: 1, name: 'A' }]));

    service.create({ name: 'B', nameEs: 'B ES' }).subscribe();
    httpTesting.expectOne(SYSTEM_TYPES_URL).flush({ id: 2, name: 'B', nameEs: 'B ES' });

    service.getAll().subscribe(refreshedResult);
    httpTesting.expectOne(SYSTEM_TYPES_URL).flush(page([{ id: 2, name: 'B' }]));

    expect(refreshedResult).toHaveBeenCalledWith(
      expect.objectContaining({ content: [{ id: 2, name: 'B' }] }),
    );
  });

  it('updates a system type', () => {
    const result = vi.fn();

    service.update(9, { name: 'Corporatiu', nameEs: 'Corporativo' }).subscribe(result);

    const request = httpTesting.expectOne(`${SYSTEM_TYPES_URL}/9`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ name: 'Corporatiu', nameEs: 'Corporativo' });
    request.flush({ id: 9, name: 'Corporatiu', nameEs: 'Corporativo' });

    expect(result).toHaveBeenCalledWith({
      id: 9,
      name: 'Corporatiu',
      nameEs: 'Corporativo',
    });
  });

  it('clears cached system types after updating one', () => {
    const refreshedResult = vi.fn();

    service.getAll().subscribe();
    httpTesting.expectOne(SYSTEM_TYPES_URL).flush(page([{ id: 1, name: 'A' }]));

    service.update(1, { name: 'B', nameEs: 'B ES' }).subscribe();
    httpTesting
      .expectOne(`${SYSTEM_TYPES_URL}/1`)
      .flush({ id: 1, name: 'B', nameEs: 'B ES' });

    service.getAll().subscribe(refreshedResult);
    httpTesting.expectOne(SYSTEM_TYPES_URL).flush(page([{ id: 1, name: 'B' }]));

    expect(refreshedResult).toHaveBeenCalledWith(
      expect.objectContaining({ content: [{ id: 1, name: 'B' }] }),
    );
  });

  it('reactivates a system type and clears the cached pages', () => {
    const result = vi.fn();
    const refreshedResult = vi.fn();

    service.getAll().subscribe();
    httpTesting.expectOne(SYSTEM_TYPES_URL).flush(page([{ id: 1, name: 'A' }]));

    service.reactivate(1).subscribe(result);
    const request = httpTesting.expectOne(`${SYSTEM_TYPES_URL}/reactivate/1`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toBeNull();
    request.flush({ id: 1, name: 'A', nameEs: 'A ES', deletedAt: null });

    service.getAll().subscribe(refreshedResult);
    httpTesting.expectOne(SYSTEM_TYPES_URL).flush(page([{ id: 1, name: 'A' }]));

    expect(result).toHaveBeenCalledWith(expect.objectContaining({ id: 1, deletedAt: null }));
    expect(refreshedResult).toHaveBeenCalledWith(expect.objectContaining({ totalElements: 1 }));
  });

  it('deletes a system type', () => {
    const result = vi.fn();

    service.delete(9).subscribe(result);

    const request = httpTesting.expectOne(`${SYSTEM_TYPES_URL}/9`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    expect(result).toHaveBeenCalledWith(null);
  });

  it('clears cached system types after deleting one', () => {
    const refreshedResult = vi.fn();

    service.getAll().subscribe();
    httpTesting.expectOne(SYSTEM_TYPES_URL).flush(page([{ id: 1, name: 'A' }]));

    service.delete(1).subscribe();
    httpTesting.expectOne(`${SYSTEM_TYPES_URL}/1`).flush(null);

    service.getAll().subscribe(refreshedResult);
    httpTesting.expectOne(SYSTEM_TYPES_URL).flush(page([]));

    expect(refreshedResult).toHaveBeenCalledWith(expect.objectContaining({ content: [] }));
  });
});

function page<T>(content: T[]): Record<string, unknown> {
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
      pageSize: 15,
      paged: true,
      sort: { empty: false, sorted: true, unsorted: false },
      unpaged: false,
    },
    size: 15,
    sort: { empty: false, sorted: true, unsorted: false },
    totalElements: content.length,
    totalPages: 1,
  };
}
