import { Signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { ActivatedRoute, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { MessageService } from 'primeng/api';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';

import { SpringPage } from '@models/page.model';
import { SoftDeleteStatus } from '@models/soft-delete-status.model';
import { ActionParams } from '@models/table.model';
import { FieldTableAction } from '../../components/fields-table/fields-table';
import { Field } from '../../fields.model';
import { FieldsService } from '../../services/fields.service';
import { FieldsList } from './fields-list';
import {
  FIELDS_LIST_RESOLVE_KEY,
  FieldsListResolvedData,
  fieldsListResolver,
} from './fields-list.resolver';

const FIELD: Field = { id: 1, name: 'Departamental', nameEs: 'Departamental ES', deletedAt: null };
const INACTIVE_FIELD: Field = { ...FIELD, deletedAt: '2026-07-22T08:00:00' };

describe('FieldsList', () => {
  let fixture: ComponentFixture<FieldsList>;
  let getAll: ReturnType<typeof vi.fn>;
  let getById: ReturnType<typeof vi.fn>;
  let reactivate: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    getAll = vi.fn(() => of(page([FIELD])));
    getById = vi.fn(() => of(INACTIVE_FIELD));
    reactivate = vi.fn(() => of(FIELD));
    const routeData: FieldsListResolvedData = { page: page([FIELD]), pageLoadFailed: false };

    await TestBed.configureTestingModule({
      imports: [FieldsList],
      providers: [
        MessageService,
        { provide: FieldsService, useValue: { getAll, getById, reactivate } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { [FIELDS_LIST_RESOLVE_KEY]: routeData } } },
        },
      ],
    })
      .overrideComponent(FieldsList, { set: { template: '' } })
      .compileComponents();
  });

  it('resolves the first page of the active fields', async () => {
    const result = TestBed.runInInjectionContext(() =>
      fieldsListResolver({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

    await firstValueFrom(result as Observable<FieldsListResolvedData>);

    expect(getAll).toHaveBeenCalledWith({ page: 0, size: 10, statusId: SoftDeleteStatus.ACTIVE });
  });

  it('consumes the resolved page without requesting it again', () => {
    createList();

    expect(getAll).not.toHaveBeenCalled();
    expect(fixture.componentInstance.itemsList()).toEqual({ items: [FIELD], total: 1 });
  });

  it('sends the filters of the form with the chosen status', () => {
    const component = createList();

    component.filtersForm.patchValue({
      name: ' Dep ',
      nameEs: 'Dep ES',
      status: SoftDeleteStatus.INACTIVE,
    });
    component.onFilterSearch();

    expect(getAll).toHaveBeenCalledWith({
      page: 0,
      size: 10,
      name: 'Dep',
      nameEs: 'Dep ES',
      statusId: SoftDeleteStatus.INACTIVE,
    });
  });

  it('sends the quick search as the back-end search', () => {
    vi.useFakeTimers();
    try {
      const component = createList();

      component.onQuickSearchChange(' trans ');
      vi.advanceTimersByTime(400);

      expect(getAll).toHaveBeenCalledWith({
        page: 0,
        size: 10,
        statusId: SoftDeleteStatus.ACTIVE,
        search: 'trans',
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('lets the status chip be taken out to list every field', () => {
    const component = createList();
    const chips = () =>
      fixture.componentInstance
        .activeFilterChips()
        .map(({ key, values, removable }) => ({ key, values, removable }));
    expect(chips()).toEqual([{ key: 'status', values: ['Actiu'], removable: true }]);

    component.onRemoveFilter('status');

    expect(component.filtersForm.controls['status'].value).toBeNull();
    expect(getAll).toHaveBeenCalledWith({ page: 0, size: 10 });
    expect(chips()).toEqual([]);
  });

  it('searches the active fields again after clearing the filters', () => {
    const component = createList();
    component.filtersForm.patchValue({ name: 'Dep', status: null });
    component.onFilterSearch();
    getAll.mockClear();

    component.reset();

    expect(getAll).toHaveBeenCalledWith({ page: 0, size: 10, statusId: SoftDeleteStatus.ACTIVE });
  });

  it('restores an inactive field from its table action and lists the active ones', () => {
    const component = createList();
    const add = vi.spyOn(TestBed.inject(MessageService), 'add');
    component.filtersForm.patchValue({ status: SoftDeleteStatus.INACTIVE });
    component.onFilterSearch();
    getAll.mockClear();

    component.onTableAction({ action: FieldTableAction.Restore, params: INACTIVE_FIELD });

    expect(reactivate).toHaveBeenCalledWith(INACTIVE_FIELD.id);
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success', summary: 'Àmbit restaurat' }),
    );
    expect(getAll).toHaveBeenCalledWith({ page: 0, size: 10, statusId: SoftDeleteStatus.ACTIVE });
  });

  it('restores an inactive field from its read-only view and closes it', () => {
    const component = createList();

    component.onTableAction({ action: FieldTableAction.View, params: INACTIVE_FIELD });
    expect(component.selectedEntityCanRestore()).toBe(true);

    component.restoreSelectedEntity();

    expect(reactivate).toHaveBeenCalledWith(INACTIVE_FIELD.id);
    expect(component.isDialogVisible()).toBe(false);
    expect(component.selectedEntityCanRestore()).toBe(false);
  });

  it('keeps the list and reports the error when the field cannot be restored', () => {
    const component = createList();
    const add = vi.spyOn(TestBed.inject(MessageService), 'add');
    reactivate.mockReturnValueOnce(throwError(() => new Error('Restore failed')));

    component.onTableAction({ action: FieldTableAction.Restore, params: INACTIVE_FIELD });

    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error', detail: "No s'ha pogut restaurar l'àmbit." }),
    );
    expect(getAll).not.toHaveBeenCalled();
    expect(component.isSaving()).toBe(false);
  });

  function createList(): {
    filtersForm: FormGroup;
    isDialogVisible: Signal<boolean>;
    isSaving: Signal<boolean>;
    selectedEntityCanRestore: Signal<boolean>;
    onFilterSearch(): void;
    onQuickSearchChange(value: string): void;
    onRemoveFilter(key: string): void;
    onTableAction(event: ActionParams<Field>): void;
    reset(): void;
    restoreSelectedEntity(): void;
  } {
    fixture = TestBed.createComponent(FieldsList);
    fixture.detectChanges();
    return fixture.componentInstance as unknown as ReturnType<typeof createList>;
  }
});

function page<TItem>(content: TItem[]): SpringPage<TItem> {
  return {
    content,
    empty: content.length === 0,
    first: true,
    last: true,
    number: 0,
    numberOfElements: content.length,
    pageable: {
      offset: 0,
      pageNumber: 0,
      pageSize: 10,
      paged: true,
      sort: { empty: true, sorted: false, unsorted: true },
      unpaged: false,
    },
    size: 10,
    sort: { empty: true, sorted: false, unsorted: true },
    totalElements: content.length,
    totalPages: 1,
  };
}
