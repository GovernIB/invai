import { Injectable, LOCALE_ID, inject } from '@angular/core';
import { SelectOption } from '@features/applications/applications.model';
import { ApplicationDocumentMimeTypeCatalogService } from '@features/applications/services/application-document-mime-type-catalog.service';
import { ApplicationDocumentStatusCatalogService } from '@features/applications/services/application-document-status-catalog.service';
import { ApplicationInfrastructureFilterOptionsService } from '@features/applications/services/application-infrastructure-filter-options.service';
import {
  EnsSubjectsService,
  SecurityLevelsService,
} from '@features/applications/services/application-security.service';
import { CategoriesService } from '@features/categories/services/categories.service';
import { CommissionsService } from '@features/commissions/services/commissions.service';
import { DocumentCategory } from '@features/document-categories/document-categories.model';
import { DocumentCategoriesService } from '@features/document-categories/services/document-categories.service';
import { ExternalSystemsService } from '@features/external-systems/services/external-systems.service';
import { FieldsService } from '@features/fields/services/fields.service';
import { ResponsibleTypesService } from '@features/maintenances/responsibles/services/responsible-types.service';
import {
  EnsRequirementsService,
  IdentityProvidersService,
  PersonalDataProcessingService,
  SecurityMeasureTypesService,
  WebContextsService,
} from '@features/maintenances/security/services/security-resource.services';
import { SystemTypesService } from '@features/system-types/services/system-types.service';
import { TechnologiesService } from '@features/technologies/services/technologies.service';
import { PageParams, SpringPage } from '@models/page.model';
import { LocalizedName, localizedName } from '@shared/utils/localized-name.utils';
import {
  catchError,
  EMPTY,
  expand,
  forkJoin,
  map,
  Observable,
  of,
  reduce,
  shareReplay,
} from 'rxjs';

import { ReportIdFilterKey } from '../forms/report-filters-form.factory';

export type ReportFilterOptions = Partial<Record<ReportIdFilterKey, SelectOption<number>[]>>;

/** Options of some filters; `failed` when a catalog could not be read (its list stays empty). */
export interface ReportFilterOptionsResult {
  options: ReportFilterOptions;
  failed: boolean;
}

const CATALOG_PAGE_SIZE = 100;

/**
 * Options of the catalog filters of the report. Each catalog is read whole (every page, deactivated
 * entries included, since an application may still point at them) and kept for the session.
 */
@Injectable({ providedIn: 'root' })
export class ReportFilterOptionsService {
  private readonly locale = inject(LOCALE_ID);
  private readonly categories = inject(CategoriesService);
  private readonly systemTypes = inject(SystemTypesService);
  private readonly fields = inject(FieldsService);
  private readonly commissions = inject(CommissionsService);
  private readonly infrastructure = inject(ApplicationInfrastructureFilterOptionsService);
  private readonly responsibleTypes = inject(ResponsibleTypesService);
  private readonly identityProviders = inject(IdentityProvidersService);
  private readonly ensSubjects = inject(EnsSubjectsService);
  private readonly personalDataProcessings = inject(PersonalDataProcessingService);
  private readonly measureTypes = inject(SecurityMeasureTypesService);
  private readonly ensRequirements = inject(EnsRequirementsService);
  private readonly securityLevels = inject(SecurityLevelsService);
  private readonly webContexts = inject(WebContextsService);
  private readonly externalSystems = inject(ExternalSystemsService);
  private readonly technologies = inject(TechnologiesService);
  private readonly documentCategories = inject(DocumentCategoriesService);
  private readonly documentStatuses = inject(ApplicationDocumentStatusCatalogService);
  private readonly mimeTypes = inject(ApplicationDocumentMimeTypeCatalogService);

  private readonly catalogs = new Map<string, Observable<SelectOption<number>[]>>();

  /** The options of the given filters. A catalog that fails leaves its filter without options. */
  getOptions(keys: readonly ReportIdFilterKey[]): Observable<ReportFilterOptionsResult> {
    if (!keys.length) return of({ options: {}, failed: false });

    const requests = Object.fromEntries(
      keys.map((key) => [
        key,
        this.catalog(key).pipe(
          map((options) => ({ options, failed: false })),
          catchError(() => of({ options: [] as SelectOption<number>[], failed: true })),
        ),
      ]),
    );
    return forkJoin(requests).pipe(
      map((results) => ({
        options: Object.fromEntries(
          Object.entries(results).map(([key, result]) => [key, result.options]),
        ) as ReportFilterOptions,
        failed: Object.values(results).some((result) => result.failed),
      })),
    );
  }

  /** The catalog behind a filter; filters on the same catalog (the fields) share one request. */
  private catalog(key: ReportIdFilterKey): Observable<SelectOption<number>[]> {
    const source = CATALOG_OF[key];
    const cached = this.catalogs.get(source);
    if (cached) return cached;

    const request$ = this.load(source).pipe(
      map((options) => [...options].sort((a, b) => a.label.localeCompare(b.label, this.locale))),
      catchError((error: unknown) => {
        this.catalogs.delete(source);
        throw error;
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.catalogs.set(source, request$);
    return request$;
  }

  private load(source: ReportCatalog): Observable<SelectOption<number>[]> {
    switch (source) {
      case 'categories':
        return this.named(this.allPages((params) => this.categories.getAll(params)));
      case 'systemTypes':
        return this.named(this.allPages((params) => this.systemTypes.getAll(params)));
      case 'fields':
        return this.named(this.allPages((params) => this.fields.getAll(params)));
      case 'commissions':
        return this.named(this.allPages((params) => this.commissions.getAll(params)));
      case 'servers':
        return this.infrastructure.getPhysicalServerOptions();
      case 'databases':
        return this.infrastructure.getDatabaseOptions();
      case 'environments':
        return this.infrastructure.getEnvironmentOptions();
      // Despite its name, it lists the systems (a server with its instance), by system id.
      case 'systems':
        return this.infrastructure.getServerOptions();
      case 'responsibleTypes':
        return this.named(this.responsibleTypes.getAll());
      case 'identityProviders':
        return this.named(this.allPages((params) => this.identityProviders.getAll(params)));
      case 'ensSubjects':
        return this.named(this.ensSubjects.getAll());
      case 'personalDataProcessings':
        return this.named(this.allPages((params) => this.personalDataProcessings.getAll(params)));
      case 'measureTypes':
        return this.named(this.allPages((params) => this.measureTypes.getAll(params)));
      case 'ensRequirements':
        return this.named(this.allPages((params) => this.ensRequirements.getAll(params)));
      case 'securityLevels':
        return this.named(this.securityLevels.getAll());
      case 'webContexts':
        return this.named(this.allPages((params) => this.webContexts.getAll(params)));
      case 'externalSystems':
        return this.named(this.allPages((params) => this.externalSystems.getAll(params)));
      case 'technologies':
        return this.named(this.allPages((params) => this.technologies.getAll(params)));
      case 'documentCategories':
        return this.allDocumentCategories().pipe(
          map((categories) => categories.map((category) => this.option(category))),
        );
      case 'documentSubcategories':
        return this.allDocumentCategories().pipe(
          map((categories) =>
            categories.flatMap((category) =>
              (category.subcategories ?? []).map((subcategory) => ({
                value: subcategory.id,
                label: `${this.label(category)} › ${this.label(subcategory)}`,
              })),
            ),
          ),
        );
      case 'documentStatuses':
        return this.named(this.documentStatuses.getAll());
      case 'mimeTypes':
        return this.mimeTypes
          .getAll()
          .pipe(
            map((types) =>
              types.map((type) => ({ value: type.id, label: `${type.name} (.${type.extension})` })),
            ),
          );
    }
  }

  private allDocumentCategories(): Observable<DocumentCategory[]> {
    return this.allPages((params) => this.documentCategories.getAll(params));
  }

  private allPages<TItem>(
    loadPage: (params: PageParams) => Observable<SpringPage<TItem>>,
  ): Observable<TItem[]> {
    const page = (number: number) => loadPage({ page: number, size: CATALOG_PAGE_SIZE });
    return page(0).pipe(
      expand((current) => (current.last ? EMPTY : page(current.number + 1))),
      reduce((items, current) => [...items, ...current.content], [] as TItem[]),
    );
  }

  private named<TItem extends LocalizedName>(
    source: Observable<TItem[]>,
  ): Observable<SelectOption<number>[]> {
    return source.pipe(map((items) => items.map((item) => this.option(item))));
  }

  private option(item: LocalizedName): SelectOption<number> {
    return { value: item.id, label: this.label(item) };
  }

  private label(item: LocalizedName): string {
    return localizedName(item, this.locale);
  }
}

type ReportCatalog =
  | 'categories'
  | 'systemTypes'
  | 'fields'
  | 'commissions'
  | 'servers'
  | 'databases'
  | 'environments'
  | 'systems'
  | 'responsibleTypes'
  | 'identityProviders'
  | 'ensSubjects'
  | 'personalDataProcessings'
  | 'measureTypes'
  | 'ensRequirements'
  | 'securityLevels'
  | 'webContexts'
  | 'externalSystems'
  | 'technologies'
  | 'documentCategories'
  | 'documentSubcategories'
  | 'documentStatuses'
  | 'mimeTypes';

/** The catalog each filter takes its ids from (see `ApplicationReportSpecification`). */
const CATALOG_OF: Record<ReportIdFilterKey, ReportCatalog> = {
  categoryIds: 'categories',
  systemTypeIds: 'systemTypes',
  fieldIds: 'fields',
  commissionIds: 'commissions',
  databaseIds: 'databases',
  serverIds: 'servers',
  environmentIds: 'environments',
  responsibleTypeIds: 'responsibleTypes',
  systemIds: 'systems',
  identityProviderIds: 'identityProviders',
  ensSubjectIds: 'ensSubjects',
  personalDataProcessingIds: 'personalDataProcessings',
  measureTypeIds: 'measureTypes',
  ensRequirementIds: 'ensRequirements',
  riskLevelIds: 'securityLevels',
  riskFieldIds: 'fields',
  webContextIds: 'webContexts',
  webContextFieldIds: 'fields',
  integrationExternalSystemIds: 'externalSystems',
  integrationTechnologyIds: 'technologies',
  documentCategoryIds: 'documentCategories',
  documentSubcategoryIds: 'documentSubcategories',
  documentStatusIds: 'documentStatuses',
  documentMimeTypeIds: 'mimeTypes',
  linkCategoryIds: 'documentCategories',
};
