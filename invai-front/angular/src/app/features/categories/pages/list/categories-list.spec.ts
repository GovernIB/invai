import { Signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of, throwError } from 'rxjs';

import { SpringPage } from '@models/page.model';
import { SoftDeleteStatus } from '@models/soft-delete-status.model';
import { ActionParams } from '@models/table.model';
import { Category } from '../../categories.model';
import { CategoryTableAction } from '../../components/categories-table/categories-table';
import { CategoriesService } from '../../services/categories.service';
import { CategoriesList } from './categories-list';
import {
  CATEGORIES_LIST_RESOLVE_KEY,
  CategoriesListResolvedData,
} from './categories-list.resolver';

const CATEGORY: Category = {
  id: 1,
  name: 'DRASSANA',
  nameEs: 'ASTILLERO',
  deletedAt: null,
};
const INACTIVE_CATEGORY: Category = { ...CATEGORY, deletedAt: '2026-07-22T08:00:00' };

describe('CategoriesList', () => {
  let fixture: ComponentFixture<CategoriesList>;
  let getAll: ReturnType<typeof vi.fn>;
  let getById: ReturnType<typeof vi.fn>;
  let reactivate: ReturnType<typeof vi.fn>;
  let routeData: CategoriesListResolvedData;

  beforeEach(async () => {
    getAll = vi.fn(() => of(page([CATEGORY])));
    getById = vi.fn(() => of(INACTIVE_CATEGORY));
    reactivate = vi.fn(() => of(CATEGORY));
    routeData = { page: page([CATEGORY]), pageLoadFailed: false };

    await TestBed.configureTestingModule({
      imports: [CategoriesList],
      providers: [
        MessageService,
        { provide: CategoriesService, useValue: { getAll, getById, reactivate } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: { [CATEGORIES_LIST_RESOLVE_KEY]: routeData },
            },
          },
        },
      ],
    })
      .overrideComponent(CategoriesList, { set: { template: '' } })
      .compileComponents();
  });

  it('should consume the resolved category page without requesting it again', () => {
    fixture = TestBed.createComponent(CategoriesList);
    fixture.detectChanges();

    expect(getAll).not.toHaveBeenCalled();
    expect(fixture.componentInstance.itemsList()).toEqual({
      items: [CATEGORY],
      total: 1,
    });
    expect(fixture.componentInstance.selectedFilters()).toBe(1);
  });

  it('searches the inactive categories when that status is chosen', () => {
    const component = createList();

    component.filtersForm.patchValue({ status: SoftDeleteStatus.INACTIVE });
    component.onFilterSearch();

    expect(getAll).toHaveBeenCalledWith({
      page: 0,
      size: 10,
      statusId: SoftDeleteStatus.INACTIVE,
    });
  });

  it('sends the filters of the form with the status', () => {
    const component = createList();

    component.filtersForm.patchValue({ name: ' DRA ', nameEs: 'AST' });
    component.onFilterSearch();

    expect(getAll).toHaveBeenCalledWith({
      page: 0,
      size: 10,
      name: 'DRA',
      nameEs: 'AST',
      statusId: SoftDeleteStatus.ACTIVE,
    });
  });

  it('sends the quick search as the back-end search', () => {
    vi.useFakeTimers();
    try {
      const component = createList();

      component.onQuickSearchChange(' oper ');
      vi.advanceTimersByTime(400);

      expect(getAll).toHaveBeenCalledWith({
        page: 0,
        size: 10,
        statusId: SoftDeleteStatus.ACTIVE,
        search: 'oper',
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the applied filters as chips and lets the status be taken out', () => {
    const component = createList();
    const chips = () =>
      fixture.componentInstance
        .activeFilterChips()
        .map(({ key, values, removable }) => ({ key, values, removable }));
    expect(chips()).toEqual([{ key: 'status', values: ['Actiu'], removable: true }]);

    component.filtersForm.patchValue({ name: 'DRASSANA' });
    component.onFilterSearch();
    expect(chips()).toEqual([
      { key: 'name', values: ['DRASSANA'], removable: true },
      { key: 'status', values: ['Actiu'], removable: true },
    ]);
    getAll.mockClear();

    component.onRemoveFilter('name');

    expect(component.filtersForm.controls['name'].value).toBeNull();
    expect(getAll).toHaveBeenCalledWith({
      page: 0,
      size: 10,
      statusId: SoftDeleteStatus.ACTIVE,
    });
    expect(chips()).toEqual([{ key: 'status', values: ['Actiu'], removable: true }]);
    getAll.mockClear();

    component.onRemoveFilter('status');

    expect(component.filtersForm.controls['status'].value).toBeNull();
    expect(getAll).toHaveBeenCalledWith({ page: 0, size: 10 });
    expect(chips()).toEqual([]);
  });

  it('should keep later searches in the component', () => {
    const component = createList();

    component.onFilterSearch();

    expect(getAll).toHaveBeenCalledWith({
      page: 0,
      size: 10,
      statusId: SoftDeleteStatus.ACTIVE,
    });
  });

  it('restores an inactive category from its table action and lists the active ones', () => {
    const component = createList();
    const add = vi.spyOn(TestBed.inject(MessageService), 'add');
    component.filtersForm.patchValue({ status: SoftDeleteStatus.INACTIVE });
    component.onFilterSearch();
    getAll.mockClear();

    component.onTableAction({ action: CategoryTableAction.Restore, params: INACTIVE_CATEGORY });

    expect(reactivate).toHaveBeenCalledWith(INACTIVE_CATEGORY.id);
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success', summary: 'Categoria restaurada' }),
    );
    expect(getAll).toHaveBeenCalledWith({
      page: 0,
      size: 10,
      statusId: SoftDeleteStatus.ACTIVE,
    });
  });

  it('restores an inactive category from its read-only view and closes it', () => {
    const component = createList();

    component.onTableAction({ action: CategoryTableAction.View, params: INACTIVE_CATEGORY });
    expect(component.selectedEntityCanRestore()).toBe(true);

    component.restoreSelectedEntity();

    expect(reactivate).toHaveBeenCalledWith(INACTIVE_CATEGORY.id);
    expect(component.isDialogVisible()).toBe(false);
    expect(component.selectedEntityCanRestore()).toBe(false);
  });

  it('keeps the list and reports the error when the category cannot be restored', () => {
    const component = createList();
    const add = vi.spyOn(TestBed.inject(MessageService), 'add');
    reactivate.mockReturnValueOnce(throwError(() => new Error('Restore failed')));

    component.onTableAction({ action: CategoryTableAction.Restore, params: INACTIVE_CATEGORY });

    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        detail: "No s'ha pogut restaurar la categoria.",
      }),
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
    onTableAction(event: ActionParams<Category>): void;
    restoreSelectedEntity(): void;
  } {
    fixture = TestBed.createComponent(CategoriesList);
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
