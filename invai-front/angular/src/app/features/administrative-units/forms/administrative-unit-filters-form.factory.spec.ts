import { TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';

import { AdministrativeUnitStateCode } from '../administrative-units.model';
import { createAdministrativeUnitFiltersForm } from './administrative-unit-filters-form.factory';

describe('createAdministrativeUnitFiltersForm', () => {
  const create = () => createAdministrativeUnitFiltersForm(TestBed.inject(FormBuilder));

  it('starts on the valid units with no text search', () => {
    expect(create().getRawValue()).toEqual({
      search: null,
      status: AdministrativeUnitStateCode.VALID,
    });
  });

  it('accepts a cleared state, meaning every state, and resets back to the valid units', () => {
    const form = create();
    form.setValue({ search: 'salut', status: null });

    expect(form.getRawValue()).toEqual({ search: 'salut', status: null });

    form.reset();
    expect(form.getRawValue()).toEqual({ search: null, status: AdministrativeUnitStateCode.VALID });
  });
});
