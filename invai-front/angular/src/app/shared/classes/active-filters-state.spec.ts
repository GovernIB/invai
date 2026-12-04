import { FormBuilder } from '@angular/forms';
import { SoftDeleteStatus } from '@models/soft-delete-status.model';
import { ActiveFilterField } from '@models/active-filter.model';
import { fnSoftDeleteStatusFilterField } from '@shared/utils/active-filters.utils';
import { ActiveFiltersState } from './active-filters-state';

describe('ActiveFiltersState', () => {
  const fb = new FormBuilder();

  function setup() {
    const form = fb.group({
      name: fb.control<string | null>(null),
      status: fb.control<SoftDeleteStatus | null>(SoftDeleteStatus.ACTIVE, {
        initialValueIsDefault: true,
      }),
    });
    let fields: ActiveFilterField[] = [];
    const state = new ActiveFiltersState(() => fields, 'ca');
    // The fields of a subclass are declared after the state of its base class is built.
    fields = [{ key: 'name', label: 'Nom' }, fnSoftDeleteStatusFilterField('Estat')];
    return { form, state };
  }

  it('shows what the last search applied, not what is still being typed', () => {
    const { form, state } = setup();
    expect(state.chips()).toEqual([]);

    state.apply(form.getRawValue());
    form.controls.name.setValue('Sanitat');

    expect(state.chips().map(({ key }) => key)).toEqual(['status']);

    state.apply(form.getRawValue());

    expect(state.chips().map(({ key, values }) => [key, values])).toEqual([
      ['name', ['Sanitat']],
      ['status', ['Actiu']],
    ]);
  });

  it('clears the field of a chip and leaves the search to the list', () => {
    const { form, state } = setup();
    state.apply(form.getRawValue());

    expect(state.clear(form, 'status')).toBe(true);
    expect(form.controls.status.value).toBeNull();
    expect(state.chips().map(({ key }) => key)).toEqual(['status']);
    expect(state.clear(form, 'missing')).toBe(false);
  });
});
