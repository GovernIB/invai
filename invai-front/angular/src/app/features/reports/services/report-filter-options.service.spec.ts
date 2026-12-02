import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { ReportFilterOptionsService } from './report-filter-options.service';

const page = <T>(content: T[], number = 0, last = true) => ({ content, number, last, totalElements: content.length });

describe('ReportFilterOptionsService', () => {
  let service: ReportFilterOptionsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: LOCALE_ID, useValue: 'es' }],
    });
    service = TestBed.inject(ReportFilterOptionsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('reads every page of a catalog and sorts its localized names', async () => {
    const result = firstValueFrom(service.getOptions(['categoryIds']));

    const first = http.expectOne((req) => req.url === '/invaiback/api/category');
    expect(first.request.params.get('page')).toBe('0');
    expect(first.request.params.get('size')).toBe('100');
    first.flush(page([{ id: 2, name: 'Zeta', nameEs: 'Zeta' }], 0, false));
    http
      .expectOne((req) => req.url === '/invaiback/api/category' && req.params.get('page') === '1')
      .flush(page([{ id: 1, name: 'Gestió', nameEs: 'Gestión' }], 1, true));

    await expect(result).resolves.toEqual({
      options: {
        categoryIds: [
          { value: 1, label: 'Gestión' },
          { value: 2, label: 'Zeta' },
        ],
      },
      failed: false,
    });
  });

  it('reads a catalog shared by several filters once', async () => {
    const result = firstValueFrom(service.getOptions(['riskFieldIds', 'webContextFieldIds']));

    http
      .expectOne((req) => req.url === '/invaiback/api/field')
      .flush(page([{ id: 4, name: 'Salut', nameEs: 'Salud' }]));

    const { options } = await result;
    expect(options.riskFieldIds).toEqual([{ value: 4, label: 'Salud' }]);
    expect(options.webContextFieldIds).toEqual([{ value: 4, label: 'Salud' }]);
  });

  it('lists the document subcategories under their category', async () => {
    const result = firstValueFrom(service.getOptions(['documentSubcategoryIds']));

    http.expectOne((req) => req.url === '/invaiback/api/documentation/category').flush(
      page([
        {
          id: 1,
          name: 'Tècnica',
          nameEs: 'Técnica',
          subcategories: [{ id: 3, name: 'Manuals', nameEs: 'Manuales', subcategories: [] }],
        },
      ]),
    );

    await expect(result).resolves.toEqual({
      options: { documentSubcategoryIds: [{ value: 3, label: 'Técnica › Manuales' }] },
      failed: false,
    });
  });

  it('leaves a failed catalog empty and says so, without losing the others', async () => {
    const result = firstValueFrom(service.getOptions(['responsibleTypeIds', 'documentStatusIds']));

    http.expectOne('/invaiback/api/responsible-type').flush('', { status: 500, statusText: 'Error' });
    http
      .expectOne('/invaiback/api/document-status')
      .flush([{ id: 1, code: 'ACTIVE', name: 'Vigent', nameEs: 'Vigente' }]);

    await expect(result).resolves.toEqual({
      options: { responsibleTypeIds: [], documentStatusIds: [{ value: 1, label: 'Vigente' }] },
      failed: true,
    });

    // The failure is not kept: the next time the catalog is asked for again.
    void firstValueFrom(service.getOptions(['responsibleTypeIds']));
    http.expectOne('/invaiback/api/responsible-type').flush([]);
  });

  it('labels the file types with their extension', async () => {
    const result = firstValueFrom(service.getOptions(['documentMimeTypeIds']));

    http
      .expectOne('/invaiback/api/mime-type')
      .flush([{ id: 9, extension: 'pdf', mimeType: 'application/pdf', name: 'PDF' }]);

    await expect(result).resolves.toEqual({
      options: { documentMimeTypeIds: [{ value: 9, label: 'PDF (.pdf)' }] },
      failed: false,
    });
  });
});
