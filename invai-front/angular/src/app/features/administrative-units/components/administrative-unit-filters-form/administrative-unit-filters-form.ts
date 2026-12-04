import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { SearchFilterGridDirective } from '@components/search-filters/search-filter-grid.directive';
import { FloatLabel } from 'primeng/floatlabel';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';

import { ADMINISTRATIVE_UNIT_STATE_OPTIONS } from '../../administrative-units.constants';
import { AdministrativeUnitFiltersFormGroup } from '../../forms/administrative-unit-filters-form.factory';

export interface AdministrativeUnitFilterLabels {
  search: string;
  status: string;
}

@Component({
  selector: 'app-administrative-unit-filters-form',
  standalone: true,
  imports: [FloatLabel, InputText, ReactiveFormsModule, SearchFilterGridDirective, Select],
  template: `
    <form class="invai-search-filter-grid--semantic" appSearchFilterGrid [formGroup]="form()">
      <div class="invai-filter-field--wide">
        <p-floatlabel class="w-full">
          <input
            [id]="idPrefix() + '-search'"
            class="w-full"
            type="search"
            formControlName="search"
            pInputText
          />
          <label [for]="idPrefix() + '-search'">{{ labels().search }}</label>
        </p-floatlabel>
      </div>

      <div class="invai-filter-field--standard">
        <p-floatlabel class="w-full">
          <p-select
            [inputId]="idPrefix() + '-status'"
            styleClass="w-full"
            formControlName="status"
            [ariaLabelledBy]="idPrefix() + '-status-label'"
            [options]="stateOptions"
            [showClear]="true"
            optionLabel="label"
            optionValue="value"
          />
          <label [id]="idPrefix() + '-status-label'" [for]="idPrefix() + '-status'">{{
            labels().status
          }}</label>
        </p-floatlabel>
      </div>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdministrativeUnitFiltersForm {
  form = input.required<AdministrativeUnitFiltersFormGroup>();
  labels = input.required<AdministrativeUnitFilterLabels>();
  idPrefix = input('administrative-units-filter');

  protected readonly stateOptions = ADMINISTRATIVE_UNIT_STATE_OPTIONS;
}
