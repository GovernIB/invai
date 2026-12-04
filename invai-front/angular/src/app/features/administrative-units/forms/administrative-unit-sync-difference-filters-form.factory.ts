import { FormBuilder, FormControl, FormGroup } from '@angular/forms';

import { AdministrativeUnitSyncDifferenceType } from '../administrative-units.model';

export interface AdministrativeUnitSyncDifferenceFiltersFormControls {
  /** `null` (cleared) means every kind of change. */
  type: FormControl<AdministrativeUnitSyncDifferenceType | null>;
}

export type AdministrativeUnitSyncDifferenceFiltersFormGroup =
  FormGroup<AdministrativeUnitSyncDifferenceFiltersFormControls>;

export type AdministrativeUnitSyncDifferenceFilters = ReturnType<
  AdministrativeUnitSyncDifferenceFiltersFormGroup['getRawValue']
>;

export function createAdministrativeUnitSyncDifferenceFiltersForm(
  formBuilder: FormBuilder,
): AdministrativeUnitSyncDifferenceFiltersFormGroup {
  return formBuilder.group({
    type: formBuilder.control<AdministrativeUnitSyncDifferenceType | null>(null),
  });
}
