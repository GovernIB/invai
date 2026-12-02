import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { SearchFilterGridDirective } from '@components/search-filters/search-filter-grid.directive';
import { FloatLabel } from 'primeng/floatlabel';
import { Select } from 'primeng/select';

import { ADMINISTRATIVE_UNIT_SYNC_DIFFERENCE_TYPE_OPTIONS } from '../../administrative-units-sync.constants';
import { AdministrativeUnitSyncDifferenceFiltersFormGroup } from '../../forms/administrative-unit-sync-difference-filters-form.factory';

export interface AdministrativeUnitSyncDifferenceFilterLabels {
  type: string;
}

/** Filters of the changes a synchronization made: only the kind of change (cleared = every kind). */
@Component({
  selector: 'app-administrative-unit-sync-difference-filters-form',
  standalone: true,
  imports: [FloatLabel, ReactiveFormsModule, SearchFilterGridDirective, Select],
  template: `
    <form class="invai-search-filter-grid--semantic" appSearchFilterGrid [formGroup]="form()">
      <div class="invai-filter-field--standard">
        <p-floatlabel class="w-full">
          <p-select
            [inputId]="idPrefix() + '-type'"
            styleClass="w-full"
            formControlName="type"
            [ariaLabelledBy]="idPrefix() + '-type-label'"
            [options]="typeOptions"
            [showClear]="true"
            optionLabel="label"
            optionValue="value"
          />
          <label [id]="idPrefix() + '-type-label'" [for]="idPrefix() + '-type'">{{
            labels().type
          }}</label>
        </p-floatlabel>
      </div>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdministrativeUnitSyncDifferenceFiltersForm {
  form = input.required<AdministrativeUnitSyncDifferenceFiltersFormGroup>();
  labels = input.required<AdministrativeUnitSyncDifferenceFilterLabels>();
  idPrefix = input('administrative-unit-sync-differences-filter');

  protected readonly typeOptions = ADMINISTRATIVE_UNIT_SYNC_DIFFERENCE_TYPE_OPTIONS;
}
