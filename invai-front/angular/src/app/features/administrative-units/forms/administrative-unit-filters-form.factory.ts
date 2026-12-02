import { FormBuilder, FormControl, FormGroup } from '@angular/forms';

import { ADMINISTRATIVE_UNITS_DEFAULT_STATE } from '../administrative-units.constants';
import { AdministrativeUnitStateCode } from '../administrative-units.model';

export interface AdministrativeUnitFiltersFormControls {
  search: FormControl<string | null>;
  /** `null` (cleared) means every state. Named `status` for the shared status-column behaviour. */
  status: FormControl<AdministrativeUnitStateCode | null>;
}

export type AdministrativeUnitFiltersFormGroup = FormGroup<AdministrativeUnitFiltersFormControls>;

export type AdministrativeUnitFilters = ReturnType<
  AdministrativeUnitFiltersFormGroup['getRawValue']
>;

export function createAdministrativeUnitFiltersForm(
  formBuilder: FormBuilder,
): AdministrativeUnitFiltersFormGroup {
  return formBuilder.group({
    search: formBuilder.control<string | null>(null),
    status: formBuilder.control<AdministrativeUnitStateCode | null>(
      ADMINISTRATIVE_UNITS_DEFAULT_STATE,
      {
        initialValueIsDefault: true,
      },
    ),
  });
}
