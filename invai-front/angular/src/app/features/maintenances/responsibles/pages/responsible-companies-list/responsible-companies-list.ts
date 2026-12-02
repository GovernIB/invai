import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ConfirmationDialogComponent } from '@components/confirmation-dialog/confirmation-dialog.component';
import { SearchFiltersComponent } from '@components/search-filters/search-filters.component';
import { SectionActionsComponent } from '@components/section-actions/section-actions.component';
import { SpringPage } from '@models/page.model';
import { TableLazyLoadEvent } from 'primeng/table';
import { Observable, switchMap, throwError } from 'rxjs';

import { ResponsibleCompaniesTable } from '../../components/responsible-maintenance-tables/responsible-maintenance-tables';
import { ResponsibleNameDialog } from '../../components/responsible-name-dialog/responsible-name-dialog';
import { ResponsibleNameFiltersForm } from '../../components/responsible-name-filters-form/responsible-name-filters-form';
import {
  ResponsibleCompanyFormGroup,
  createResponsibleCompanyFiltersForm,
  createResponsibleCompanyForm,
} from '../../forms/responsible-forms.factory';
import { RESPONSIBLE_COMPANY_COLUMNS } from '../../responsibles.constants';
import { RESPONSIBLE_COMMON_COPY, RESPONSIBLE_COMPANY_COPY } from '../../responsibles.i18n';
import {
  ResponsibleCompany,
  ResponsibleCompanyFilters,
  ResponsibleCompanyInput,
  ResponsibleCompanyPageParams,
} from '../../responsibles.model';
import { toResponsibleNamePageParams } from '../../responsibles.utils';
import { ResponsibleCompaniesService } from '../../services/responsible-companies.service';
import { ResponsibleMaintenanceListBase } from '../responsible-maintenance-list.base';
import { ActiveFiltersComponent } from '@components/active-filters/active-filters.component';
import { ActiveFilterField } from '@models/active-filter.model';
import { fnSoftDeleteStatusFilterField } from '@shared/utils/active-filters.utils';

@Component({
  selector: 'app-responsible-companies-list',
  standalone: true,
  imports: [
    ActiveFiltersComponent,
    ConfirmationDialogComponent,
    ResponsibleCompaniesTable,
    ResponsibleNameDialog,
    ResponsibleNameFiltersForm,
    SearchFiltersComponent,
    SectionActionsComponent,
  ],
  templateUrl: './responsible-companies-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResponsibleCompaniesList extends ResponsibleMaintenanceListBase<
  ResponsibleCompany,
  ResponsibleCompanyInput,
  ResponsibleCompanyFilters,
  ResponsibleCompanyPageParams,
  ResponsibleCompanyFormGroup
> {
  protected override readonly ALL_TABLE_COLUMNS = RESPONSIBLE_COMPANY_COLUMNS;
  protected override readonly filtersForm = createResponsibleCompanyFiltersForm(this.fb);
  protected override readonly entityForm = createResponsibleCompanyForm(this.fb);
  protected override readonly copy = RESPONSIBLE_COMPANY_COPY;
  protected readonly commonCopy = RESPONSIBLE_COMMON_COPY;
  protected readonly filterLabels = {
    nif: this.copy.nif,
    name: this.copy.name,
    status: this.commonCopy.status,
  };
  protected override readonly ACTIVE_FILTER_FIELDS: ActiveFilterField<keyof ResponsibleCompanyFilters>[] = [
    { key: 'nif', label: this.filterLabels.nif },
    { key: 'name', label: this.filterLabels.name },
    fnSoftDeleteStatusFilterField(this.filterLabels.status),
  ];

  private readonly service = inject(ResponsibleCompaniesService);

  protected override entityLabel(item: ResponsibleCompany | null): string {
    return item?.name ?? '';
  }

  protected override prepareEntityForm(item: ResponsibleCompany | null): void {
    this.entityForm.reset({ name: item?.name ?? '', nif: item?.nif ?? '' });
  }

  protected override toInput(): ResponsibleCompanyInput {
    return {
      name: this.entityForm.controls.name.value.trim(),
      nif: this.entityForm.controls.nif.value.trim() || null,
    };
  }

  protected override toPageParams(
    filters: ResponsibleCompanyFilters,
    event: TableLazyLoadEvent | undefined,
    quickSearch: string,
  ): ResponsibleCompanyPageParams {
    return {
      ...toResponsibleNamePageParams(filters, event, quickSearch),
      nif: filters.nif?.trim() || undefined,
    };
  }

  protected override listRequest(
    params: ResponsibleCompanyPageParams,
  ): Observable<SpringPage<ResponsibleCompany>> {
    return this.service.getPage(params);
  }

  protected override getByIdRequest(id: number): Observable<ResponsibleCompany> {
    return this.service.getById(id);
  }

  protected override createRequest(input: ResponsibleCompanyInput): Observable<ResponsibleCompany> {
    return this.service.create(input);
  }

  protected override updateRequest(
    id: number,
    input: ResponsibleCompanyInput,
  ): Observable<ResponsibleCompany> {
    return this.service.update(id, input);
  }

  protected override deactivateRequest(id: number): Observable<void> {
    return this.service.deactivate(id);
  }

  protected override restoreRequest(id: number): Observable<ResponsibleCompany> {
    return this.service
      .getById(id)
      .pipe(
        switchMap((company) =>
          this.service
            .getPage({ page: 0, size: 1000, name: company.name, statusId: 1 })
            .pipe(
              switchMap((page) =>
                page.content.some(
                  (candidate) =>
                    candidate.id !== id &&
                    candidate.name.trim().toLocaleLowerCase() ===
                      company.name.trim().toLocaleLowerCase(),
                )
                  ? throwError(() => new Error(RESPONSIBLE_COMMON_COPY.duplicateRestore))
                  : this.service.reactivate(id),
              ),
            ),
        ),
      );
  }

  protected override mutationErrorDetail(error: unknown, fallback: string): string {
    return error instanceof Error && error.message ? error.message : fallback;
  }
}
