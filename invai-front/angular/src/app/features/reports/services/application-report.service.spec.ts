import { HttpHeaders, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { ApplicationReportService } from './application-report.service';

describe('ApplicationReportService', () => {
  let service: ApplicationReportService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ApplicationReportService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('asks for a page with the criteria as query parameters', async () => {
    const page = firstValueFrom(
      service.getPage(
        { statusIds: [1], fieldIds: [2, 3], prefix: ' INV ', description: '' },
        { page: 2, size: 20, sort: 'name,desc' },
      ),
    );

    const request = http.expectOne((req) => req.url === '/invaiback/api/report/application/all');
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('size')).toBe('20');
    expect(request.request.params.get('sort')).toBe('name,desc');
    expect(request.request.params.getAll('statusIds')).toEqual(['1']);
    expect(request.request.params.getAll('fieldIds')).toEqual(['2', '3']);
    expect(request.request.params.get('prefix')).toBe('INV');
    expect(request.request.params.has('description')).toBe(false);
    request.flush({ content: [], totalElements: 0 });

    await expect(page).resolves.toEqual({ content: [], totalElements: 0 });
  });

  it('reads the columns once', async () => {
    const first = firstValueFrom(service.getColumns());
    http
      .expectOne('/invaiback/api/report/application/columns')
      .flush([{ key: 'code', name: 'Codi' }]);

    await expect(first).resolves.toEqual([{ key: 'code', name: 'Codi' }]);
    await expect(firstValueFrom(service.getColumns())).resolves.toEqual([{ key: 'code', name: 'Codi' }]);
    http.expectNone('/invaiback/api/report/application/columns');
  });

  it('exports with the filters and columns in the body and the sort in the URL', async () => {
    const file = firstValueFrom(
      service.export({ statusIds: [1], categoryIds: [], quickSearch: '' }, ['code', 'name'], 'code,asc'),
    );

    const request = http.expectOne((req) => req.url === '/invaiback/api/report/application/export');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ filters: { statusIds: [1] }, columns: ['code', 'name'] });
    expect(request.request.params.get('sort')).toBe('code,asc');
    expect(request.request.responseType).toBe('blob');
    const blob = new Blob(['id;Codi']);
    request.flush(blob, {
      headers: new HttpHeaders({
        'Content-Disposition': "attachment; filename*=UTF-8''informe-aplicacions.csv",
      }),
    });

    await expect(file).resolves.toEqual({ blob, fileName: 'informe-aplicacions.csv' });
  });

  it('names the export when the response does not', async () => {
    const file = firstValueFrom(service.export({}, ['code']));

    const request = http.expectOne((req) => req.url === '/invaiback/api/report/application/export');
    expect(request.request.params.has('sort')).toBe(false);
    request.flush(new Blob(['']));

    await expect(file).resolves.toEqual(expect.objectContaining({ fileName: 'informe-aplicacions.csv' }));
  });
});
