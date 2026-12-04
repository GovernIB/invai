import { TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { ApplicationStatus } from '@features/applications/applications.model';

import { REPORT_FILTER_GROUPS } from '../reports.filters';
import {
  countReportFilters,
  createReportFiltersForm,
  ReportFilterKey,
  toReportCriteria,
} from './report-filters-form.factory';

describe('createReportFiltersForm', () => {
  const create = () => createReportFiltersForm(TestBed.inject(FormBuilder));

  it('filters nothing but the active status by default', () => {
    const form = create();

    expect(form.controls.status.value).toBe(ApplicationStatus.ACTIVE);
    expect(countReportFilters(form.getRawValue())).toBe(1);
    expect(toReportCriteria(form.getRawValue())).toEqual(
      expect.objectContaining({ statusIds: [ApplicationStatus.ACTIVE], categoryIds: [], prefix: '' }),
    );
  });

  it('goes back to the active status on reset', () => {
    const form = create();
    form.controls.status.setValue(null);
    form.controls.categoryIds.setValue([4]);

    form.reset();

    expect(form.controls.status.value).toBe(ApplicationStatus.ACTIVE);
    expect(form.controls.categoryIds.value).toEqual([]);
  });

  it('has one control per filter shown in the panel', () => {
    const shown = REPORT_FILTER_GROUPS.flatMap((group) => group.filters.map(({ key }) => key));
    expect([...shown].sort()).toEqual((Object.keys(create().controls) as ReportFilterKey[]).sort());
  });

  it('turns the form value into the criteria of the back-end', () => {
    const form = create();
    form.patchValue({
      status: null,
      incomplete: true,
      hasIntegration: true,
      fieldIds: [2, 5],
      responsibleIds: [{ id: 11, label: 'Ada Lovelace' }],
      authorizedPersonIds: [{ id: 12, label: 'Alan Turing' }],
      admUnitCodes: [{ id: 'A04', label: 'Direcció General (A04)' }],
      technologySearch: 'java',
    });

    const criteria = toReportCriteria(form.getRawValue(), 'subvencions');

    expect(criteria).toEqual(
      expect.objectContaining({
        statusIds: [],
        incomplete: true,
        hasIntegration: true,
        hasData: undefined,
        fieldIds: [2, 5],
        responsibleIds: [11],
        authorizedPersonIds: [12],
        admUnitCodes: ['A04'],
        technologySearch: 'java',
        quickSearch: 'subvencions',
      }),
    );
    expect(criteria).not.toHaveProperty('status');
  });

  it('asks for every application while the incomplete-data switch is off', () => {
    const form = create();

    for (const incomplete of [null, false]) {
      form.controls.incomplete.setValue(incomplete);
      expect(toReportCriteria(form.getRawValue()).incomplete).toBeUndefined();
    }
  });

  it('counts the filters of some keys only', () => {
    const form = create();
    form.patchValue({ riskSearch: 'alt', riskLevelIds: [1], prefix: ' ' });

    expect(countReportFilters(form.getRawValue(), ['riskSearch', 'riskLevelIds', 'prefix'])).toBe(2);
  });
});
