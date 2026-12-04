import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { SearchFilterGridDirective } from '@components/search-filters/search-filter-grid.directive';
import { SOFT_DELETE_STATUS_OPTIONS } from '@shared/constants/soft-delete-status.constants';
import { FloatLabel } from 'primeng/floatlabel';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';

import { ResponsiblePersonFiltersFormGroup } from '../../forms/responsible-forms.factory';
import { ResponsibleCompanyOption } from '../../responsibles.model';

export interface ResponsiblePersonFilterLabels {
  company: string;
  firstName: string;
  lastName: string;
  email: string;
  status: string;
  companyFilterAriaLabel: string;
}

export const RESPONSIBLE_PERSON_ORIGIN_LABEL = $localize`:@@personOrigin:Origen`;
export const RESPONSIBLE_PERSON_ORIGIN_OPTIONS = [
  { label: $localize`:@@externalPeople:Persones externes`, value: false },
  { label: $localize`Personal CAIB`, value: true },
];

@Component({
  selector: 'app-responsible-person-filters-form',
  standalone: true,
  imports: [FloatLabel, InputText, ReactiveFormsModule, SearchFilterGridDirective, Select],
  templateUrl: './responsible-person-filters-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResponsiblePersonFiltersForm {
  form = input.required<ResponsiblePersonFiltersFormGroup>();
  labels = input.required<ResponsiblePersonFilterLabels>();
  companyOptions = input.required<ResponsibleCompanyOption[]>();
  protected readonly originLabel = RESPONSIBLE_PERSON_ORIGIN_LABEL;
  protected readonly originOptions = RESPONSIBLE_PERSON_ORIGIN_OPTIONS;
  protected readonly statusOptions = SOFT_DELETE_STATUS_OPTIONS;
}
