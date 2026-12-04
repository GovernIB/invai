import { TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';

import { AdministrativeUnitSyncDifferenceType } from '../administrative-units.model';
import { createAdministrativeUnitSyncDifferenceFiltersForm } from './administrative-unit-sync-difference-filters-form.factory';

describe('createAdministrativeUnitSyncDifferenceFiltersForm', () => {
  const create = () =>
    createAdministrativeUnitSyncDifferenceFiltersForm(TestBed.inject(FormBuilder));

  it('starts on every kind of change and resets back to it', () => {
    const form = create();
    expect(form.getRawValue()).toEqual({ type: null });

    form.setValue({ type: AdministrativeUnitSyncDifferenceType.REMOVED });
    expect(form.getRawValue()).toEqual({ type: AdministrativeUnitSyncDifferenceType.REMOVED });

    form.reset();
    expect(form.getRawValue()).toEqual({ type: null });
  });
});
