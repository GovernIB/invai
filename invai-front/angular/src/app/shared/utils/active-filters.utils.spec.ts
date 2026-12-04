import { FormBuilder } from '@angular/forms';
import { ActiveFilterField } from '@models/active-filter.model';
import { SoftDeleteStatus } from '@models/soft-delete-status.model';
import {
  fnBuildActiveFilterChips,
  fnClearFilterControl,
  fnOptionsFilterFormat,
  fnSoftDeleteStatusFilterField,
  fnYesNoFilterFormat,
} from './active-filters.utils';

describe('active filters utils', () => {
  const fb = new FormBuilder();

  describe('fnBuildActiveFilterChips', () => {
    it('shows only the applied filters that have a field, in the order of the fields', () => {
      const fields: ActiveFilterField[] = [
        { key: 'status', label: 'Estat' },
        { key: 'name', label: 'Nom' },
        { key: 'code', label: 'Codi' },
      ];

      const chips = fnBuildActiveFilterChips(
        { name: '  Sanitat ', code: '   ', status: null, hidden: 'x' },
        fields,
        'ca',
      );

      expect(chips).toEqual([{ key: 'name', label: 'Nom', values: ['Sanitat'], removable: true }]);
    });

    it('reads options, dates, labelled values and switches without a format', () => {
      const chips = fnBuildActiveFilterChips(
        {
          people: [
            { value: 1, label: 'Anna Puig' },
            { value: 2, label: 'Pere Mas' },
          ],
          from: new Date(2026, 0, 31),
          incomplete: true,
          deleted: false,
          port: 1521,
          ids: [],
        },
        [
          { key: 'people', label: 'Responsables' },
          { key: 'from', label: 'Des de' },
          { key: 'incomplete', label: 'Dades incompletes' },
          { key: 'deleted', label: 'Esborrades' },
          { key: 'port', label: 'Port' },
          { key: 'ids', label: 'Categories' },
        ],
        'ca',
      );

      expect(chips).toEqual([
        { key: 'people', label: 'Responsables', values: ['Anna Puig', 'Pere Mas'], removable: true },
        { key: 'from', label: 'Des de', values: ['31/01/2026'], removable: true },
        { key: 'incomplete', label: 'Dades incompletes', values: [], removable: true },
        { key: 'port', label: 'Port', values: ['1521'], removable: true },
      ]);
    });

    it('names chosen options by their label, and keeps a value whose option is not loaded', () => {
      const options = [
        { value: 3, label: 'Habitatge i Territori' },
        { value: 4, label: 'Salut' },
      ];
      const chips = fnBuildActiveFilterChips(
        { categoryIds: [4, 9], layerId: 7 },
        [
          { key: 'categoryIds', label: 'Categories', format: fnOptionsFilterFormat(() => options) },
          {
            key: 'layerId',
            label: 'Capa',
            format: fnOptionsFilterFormat(() => [{ id: 7, label: 'Presentació' }], 'id'),
          },
        ],
        'ca',
      );

      expect(chips.map(({ values }) => values)).toEqual([['Salut', '9'], ['Presentació']]);
    });

    it('shows "no" as a filter where the field reads yes and no', () => {
      const chips = fnBuildActiveFilterChips(
        { hasData: false },
        [{ key: 'hasData', label: 'Amb dades', format: fnYesNoFilterFormat('Sí', 'No') }],
        'ca',
      );

      expect(chips).toEqual([
        { key: 'hasData', label: 'Amb dades', values: ['No'], removable: true },
      ]);
    });

    it('reads the soft-delete status by its label, fixed where the list needs it', () => {
      const filters = { status: SoftDeleteStatus.INACTIVE };

      expect(fnBuildActiveFilterChips(filters, [fnSoftDeleteStatusFilterField('Estat')], 'ca')).toEqual(
        [{ key: 'status', label: 'Estat', values: ['Inactiu'], removable: true }],
      );
      expect(
        fnBuildActiveFilterChips(
          filters,
          [fnSoftDeleteStatusFilterField('Estat', { removable: false })],
          'ca',
        )[0].removable,
      ).toBe(false);
    });

    it('shows nothing before the first search', () => {
      expect(fnBuildActiveFilterChips(null, [{ key: 'name', label: 'Nom' }], 'ca')).toEqual([]);
    });
  });

  describe('fnClearFilterControl', () => {
    it('puts back the start of a field that starts empty', () => {
      const form = fb.group({
        name: fb.control<string | null>('Sanitat'),
        prefix: fb.nonNullable.control(''),
        ids: fb.nonNullable.control<number[]>([1, 2]),
      });
      form.controls.prefix.setValue('APP');

      fnClearFilterControl(form.controls.name);
      fnClearFilterControl(form.controls.prefix);
      fnClearFilterControl(form.controls.ids);

      expect(form.getRawValue()).toEqual({ name: null, prefix: '', ids: [] });
      expect(form.dirty).toBe(true);
    });

    it('empties a field that starts on a value, such as the active status', () => {
      const status = fb.control<SoftDeleteStatus | null>(SoftDeleteStatus.ACTIVE, {
        initialValueIsDefault: true,
      });

      fnClearFilterControl(status);

      expect(status.value).toBeNull();
    });

    it('turns a switch off, but empties a yes/no choice whose "no" filters too', () => {
      const incomplete = fb.nonNullable.control(false);
      incomplete.setValue(true);
      const personalCaib = fb.control<boolean | null>(false, { initialValueIsDefault: true });

      fnClearFilterControl(incomplete, { key: 'incomplete', label: 'Dades incompletes' });
      fnClearFilterControl(personalCaib, {
        key: 'personalCaib',
        label: 'Origen',
        format: fnYesNoFilterFormat('Personal CAIB', 'Persones externes'),
      });

      expect(incomplete.value).toBe(false);
      expect(personalCaib.value).toBeNull();
    });
  });
});
