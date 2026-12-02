import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import {
  AdministrativeUnitPageParams,
  AdministrativeUnitStateCode,
  AdministrativeUnitSyncDifferenceType,
  AdministrativeUnitSyncResult,
  AdministrativeUnitSyncType,
} from '../administrative-units.model';
import { AdministrativeUnitsService } from './administrative-units.service';

const ADMINISTRATIVE_UNITS_URL = '/invaiback/api/adm-unit';

describe('AdministrativeUnitsService', () => {
  let service: AdministrativeUnitsService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AdministrativeUnitsService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('loads the unified DIR3 page with pagination and sorting', () => {
    service.getPage({ page: 1, size: 20, sort: ['name,asc', 'code,desc'] }).subscribe();
    const request = httpTesting.expectOne(req => req.url === ADMINISTRATIVE_UNITS_URL);
    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('size')).toBe('20');
    expect(request.request.params.getAll('sort')).toEqual(['name,asc', 'code,desc']);
    request.flush(page([unit('D1', 'Department')]));
  });

  it('shares only blank searches and keys pages independently', () => {
    service.getPage({ page: 0, search: '   ' }).subscribe();
    service.getPage({ page: 0 }).subscribe();
    httpTesting.expectOne(`${ADMINISTRATIVE_UNITS_URL}?page=0`).flush(page([]));
    service.getPage({ page: 1 }).subscribe();
    httpTesting.expectOne(`${ADMINISTRATIVE_UNITS_URL}?page=1`).flush(page([]));
    for (let index = 0; index < 2; index++) {
      service.getPage({ page: 0, search: '  Educació  ' }).subscribe();
      const request = httpTesting.expectOne(req => req.url === ADMINISTRATIVE_UNITS_URL);
      expect(request.request.params.get('search')).toBe('Educació');
      request.flush(page([]));
    }
  });

  it('sends the state, parent and minimum level filters only when they are set', () => {
    service.getPage({
      page: 0,
      state: AdministrativeUnitStateCode.VALID,
      parentCode: ' A04003003 ',
      minLevel: 1,
    }).subscribe();
    const filtered = httpTesting.expectOne(req => req.url === ADMINISTRATIVE_UNITS_URL);
    expect(filtered.request.params.get('state')).toBe('V');
    expect(filtered.request.params.get('parentCode')).toBe('A04003003');
    expect(filtered.request.params.get('minLevel')).toBe('1');
    filtered.flush(page([]));

    service.getPage({ page: 0, size: 10 }).subscribe();
    const unfiltered = httpTesting.expectOne(req => req.url === ADMINISTRATIVE_UNITS_URL);
    expect(unfiltered.request.params.has('state')).toBe(false);
    expect(unfiltered.request.params.has('parentCode')).toBe(false);
    expect(unfiltered.request.params.has('minLevel')).toBe(false);
    unfiltered.flush(page([]));
  });

  it('keeps a cached page per state, parent and minimum level', () => {
    const results: string[][] = [];
    const load = (params: AdministrativeUnitPageParams) =>
      service.getPage({ page: 0, size: 10, ...params })
        .subscribe(result => results.push(result.content.map(({ code }) => code)));

    load({ state: AdministrativeUnitStateCode.VALID });
    httpTesting.expectOne(req => req.params.get('state') === 'V').flush(page([unit('V1', 'Valid')]));
    load({});
    httpTesting.expectOne(req => req.url === ADMINISTRATIVE_UNITS_URL && !req.params.has('state'))
      .flush(page([unit('E1', 'Extinct')]));
    load({ state: AdministrativeUnitStateCode.VALID, minLevel: 1 });
    httpTesting.expectOne(req => req.params.get('minLevel') === '1').flush(page([unit('R', 'Root')]));
    load({ parentCode: 'R' });
    httpTesting.expectOne(req => req.params.get('parentCode') === 'R').flush(page([unit('C', 'Child', 'R')]));

    load({ state: AdministrativeUnitStateCode.VALID });
    load({});
    httpTesting.expectNone(req => req.url === ADMINISTRATIVE_UNITS_URL);
    expect(results).toEqual([['V1'], ['E1'], ['R'], ['C'], ['V1'], ['E1']]);
  });

  it('evicts failed entries and clears successful pages explicitly', () => {
    service.getPage().subscribe({ error: () => {} });
    httpTesting.expectOne(ADMINISTRATIVE_UNITS_URL).flush('failed', { status: 500, statusText: 'Error' });
    service.getPage().subscribe();
    httpTesting.expectOne(ADMINISTRATIVE_UNITS_URL).flush(page([]));
    service.clearCache();
    service.getPage().subscribe();
    httpTesting.expectOne(ADMINISTRATIVE_UNITS_URL).flush(page([]));
  });

  describe('whole tree', () => {
    const TREE_URL = `${ADMINISTRATIVE_UNITS_URL}/tree`;
    const tree = {
      admUnit: [{ ...unit('R', 'Root'), children: [{ ...unit('C', 'Child', 'R'), children: [] }] }],
    };

    it('asks for the tree with the filters that are set and answers its top units', () => {
      let roots: unknown;
      service
        .getTree({
          search: ' salut ',
          state: AdministrativeUnitStateCode.VALID,
          parentCode: ' ',
          minLevel: 1,
        })
        .subscribe((result) => (roots = result));
      const request = httpTesting.expectOne((req) => req.url === TREE_URL);
      expect(request.request.method).toBe('GET');
      expect(request.request.params.get('search')).toBe('salut');
      expect(request.request.params.get('state')).toBe('V');
      expect(request.request.params.get('minLevel')).toBe('1');
      expect(request.request.params.has('parentCode')).toBe(false);
      expect(request.request.params.has('page')).toBe(false);
      request.flush(tree);

      expect(roots).toEqual(tree.admUnit);
    });

    it('answers no units when the back-end sends no list', () => {
      let roots: unknown;
      service.getTree().subscribe((result) => (roots = result));
      httpTesting.expectOne(TREE_URL).flush({ admUnit: null });

      expect(roots).toEqual([]);
    });

    it('shares the trees without a search until the cache is cleared, as a sync does', () => {
      const valid = { state: AdministrativeUnitStateCode.VALID, minLevel: 1 };
      service.getTree(valid).subscribe();
      httpTesting.expectOne((req) => req.url === TREE_URL).flush(tree);
      service.getTree(valid).subscribe();
      httpTesting.expectNone((req) => req.url === TREE_URL);

      service.getTree({ ...valid, search: 'salut' }).subscribe();
      service.getTree({ ...valid, search: 'salut' }).subscribe();
      const searches = httpTesting.match(
        (req) => req.url === TREE_URL && req.params.get('search') === 'salut',
      );
      expect(searches).toHaveLength(2);
      searches.forEach((request) => request.flush(tree));

      service.clearCache();
      service.getTree(valid).subscribe();
      httpTesting.expectOne((req) => req.url === TREE_URL).flush(tree);
    });
  });

  describe('synchronization with DIR3CAIB', () => {
    const SYNC = {
      id: 7,
      type: AdministrativeUnitSyncType.MANUAL,
      startedAt: '2026-11-26T10:00:00',
      finishedAt: '2026-11-26T10:00:20',
      result: AdministrativeUnitSyncResult.OK,
      failureReason: null,
      addedCount: 1,
      modifiedCount: 2,
      removedCount: 0,
      executedBy: 'user',
    };

    it('launches a synchronization with an empty POST and drops the cached pages after it', () => {
      service.getPage({ page: 0 }).subscribe();
      httpTesting.expectOne(`${ADMINISTRATIVE_UNITS_URL}?page=0`).flush(page([]));

      let result: unknown;
      service.synchronize().subscribe((sync) => (result = sync));
      const request = httpTesting.expectOne(`${ADMINISTRATIVE_UNITS_URL}/sync`);
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toBeNull();
      request.flush(SYNC);
      expect(result).toEqual(SYNC);

      service.getPage({ page: 0 }).subscribe();
      httpTesting.expectOne(`${ADMINISTRATIVE_UNITS_URL}?page=0`).flush(page([]));
    });

    it('keeps the cached pages when the synchronization is refused', () => {
      service.getPage({ page: 0 }).subscribe();
      httpTesting.expectOne(`${ADMINISTRATIVE_UNITS_URL}?page=0`).flush(page([]));

      service.synchronize().subscribe({ error: () => {} });
      httpTesting
        .expectOne(`${ADMINISTRATIVE_UNITS_URL}/sync`)
        .flush(
          { error: 'Error', message: 'Ja hi ha una sincronització en curs' },
          { status: 400, statusText: 'Bad Request' },
        );

      service.getPage({ page: 0 }).subscribe();
      httpTesting.expectNone(`${ADMINISTRATIVE_UNITS_URL}?page=0`);
    });

    it('reads the last synchronization, and null when none has run (HTTP 204)', () => {
      const results: unknown[] = [];
      service.getLastSync().subscribe((sync) => results.push(sync));
      httpTesting.expectOne(`${ADMINISTRATIVE_UNITS_URL}/sync/last`).flush(SYNC);
      service.getLastSync().subscribe((sync) => results.push(sync));
      httpTesting
        .expectOne(`${ADMINISTRATIVE_UNITS_URL}/sync/last`)
        .flush(null, { status: 204, statusText: 'No Content' });

      expect(results).toEqual([SYNC, null]);
    });

    it('pages the differences of a synchronization, filtered by kind only when one is chosen', () => {
      service
        .getSyncDifferences(7, {
          page: 1,
          size: 10,
          sort: 'unitCode,asc',
          type: AdministrativeUnitSyncDifferenceType.MODIFIED,
        })
        .subscribe();
      const filtered = httpTesting.expectOne(
        (req) => req.url === `${ADMINISTRATIVE_UNITS_URL}/sync/7/differences`,
      );
      expect(filtered.request.params.get('page')).toBe('1');
      expect(filtered.request.params.get('sort')).toBe('unitCode,asc');
      expect(filtered.request.params.get('type')).toBe('MODIFIED');
      filtered.flush(page([]));

      service.getSyncDifferences(7, { page: 0, size: 10 }).subscribe();
      const unfiltered = httpTesting.expectOne(
        (req) => req.url === `${ADMINISTRATIVE_UNITS_URL}/sync/7/differences`,
      );
      expect(unfiltered.request.params.has('type')).toBe(false);
      unfiltered.flush(page([]));
    });
  });
});

function unit(code: string, name: string, parentCode: string | null = null) {
  return { code, name, parentCode, level: parentCode ? 2 : 1 };
}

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
