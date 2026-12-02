import { Signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { ActivatedRoute, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { MessageService } from 'primeng/api';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';

import { SpringPage } from '@models/page.model';
import { SoftDeleteStatus } from '@models/soft-delete-status.model';
import { ActionParams } from '@models/table.model';
import { SystemTypeTableAction } from '../../components/system-types-table/system-types-table';
import { SystemType } from '../../system-types.model';
import { SystemTypesService } from '../../services/system-types.service';
import { SystemTypesList } from './system-types-list';
import {
  SYSTEM_TYPES_LIST_RESOLVE_KEY,
  SystemTypesListResolvedData,
  systemTypesListResolver,
} from './system-types-list.resolver';

const SYSTEM_TYPE: SystemType = { id: 1, name: 'Web', nameEs: 'Web ES', deletedAt: null };
const INACTIVE_SYSTEM_TYPE: SystemType = { ...SYSTEM_TYPE, deletedAt: '2026-07-22T08:00:00' };

describe('SystemTypesList', () => {
  let fixture: ComponentFixture<SystemTypesList>;
  let getAll: ReturnType<typeof vi.fn>;
  let getById: ReturnType<typeof vi.fn>;
  let reactivate: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    getAll = vi.fn(() => of(page([SYSTEM_TYPE])));
    getById = vi.fn(() => of(INACTIVE_SYSTEM_TYPE));
    reactivate = vi.fn(() => of(SYSTEM_TYPE));
    const routeData: SystemTypesListResolvedData = {
      page: page([SYSTEM_TYPE]),
      pageLoadFailed: false,
    };

    await TestBed.configureTestingModule({
      imports: [SystemTypesList],
      providers: [
        MessageService,
        { provide: SystemTypesService, useValue: { getAll, getById, reactivate } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { [SYSTEM_TYPES_LIST_RESOLVE_KEY]: routeData } } },
        },
      ],
    })
      .overrideComponent(SystemTypesList, { set: { template: '' } })
      .compileComponents();
  });

  it('resolves the first page of the active system types', async () => {
    const result = TestBed.runInInjectionContext(() =>
      systemTypesListResolver({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

    await firstValueFrom(result as Observable<SystemTypesListResolvedData>);

    expect(getAll).toHaveBeenCalledWith({ page: 0, size: 10, statusId: SoftDeleteStatus.ACTIVE });
  });

  it('consumes the resolved page without requesting it again', () => {
    createList();

    expect(getAll).not.toHaveBeenCalled();
    expect(fixture.componentInstance.itemsList()).toEqual({ items: [SYSTEM_TYPE], total: 1 });
  });

  it('sends the filters of the form with the chosen status', () => {
    const component = createList();

    component.filtersForm.patchValue({
      name: ' Web ',
      nameEs: 'Web ES',
      status: SoftDeleteStatus.INACTIVE,
    });
    component.onFilterSearch();

    expect(getAll).toHaveBeenCalledWith({
      page: 0,
      size: 10,
      name: 'Web',
      nameEs: 'Web ES',
      statusId: SoftDeleteStatus.INACTIVE,
    });
  });

  it('sends the quick search as the back-end search', () => {
    vi.useFakeTimers();
    try {
      const component = createList();

      component.onQuickSearchChange(' port ');
      vi.advanceTimersByTime(400);

      expect(getAll).toHaveBeenCalledWith({
        page: 0,
        size: 10,
        statusId: SoftDeleteStatus.ACTIVE,
        search: 'port',
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('lets the status chip be taken out to list every system type', () => {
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

  it('searches the active system types again after clearing the filters', () => {
    const component = createList();
    component.filtersForm.patchValue({ name: 'Web', status: null });
    component.onFilterSearch();
    getAll.mockClear();

    component.reset();

    expect(getAll).toHaveBeenCalledWith({ page: 0, size: 10, statusId: SoftDeleteStatus.ACTIVE });
  });

  it('restores an inactive system type from its table action and lists the active ones', () => {
    const component = createList();
    const add = vi.spyOn(TestBed.inject(MessageService), 'add');
    component.filtersForm.patchValue({ status: SoftDeleteStatus.INACTIVE });
    component.onFilterSearch();
    getAll.mockClear();

    component.onTableAction({
      action: SystemTypeTableAction.Restore,
      params: INACTIVE_SYSTEM_TYPE,
    });

    expect(reactivate).toHaveBeenCalledWith(INACTIVE_SYSTEM_TYPE.id);
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success', summary: "Sistema d'informació restaurat" }),
    );
    expect(getAll).toHaveBeenCalledWith({ page: 0, size: 10, statusId: SoftDeleteStatus.ACTIVE });
  });

  it('restores an inactive system type from its read-only view and closes it', () => {
    const component = createList();

    component.onTableAction({ action: SystemTypeTableAction.View, params: INACTIVE_SYSTEM_TYPE });
    expect(component.selectedEntityCanRestore()).toBe(true);

    component.restoreSelectedEntity();

    expect(reactivate).toHaveBeenCalledWith(INACTIVE_SYSTEM_TYPE.id);
    expect(component.isDialogVisible()).toBe(false);
    expect(component.selectedEntityCanRestore()).toBe(false);
  });

  it('keeps the list and reports the error when the system type cannot be restored', () => {
    const component = createList();
    const add = vi.spyOn(TestBed.inject(MessageService), 'add');
    reactivate.mockReturnValueOnce(throwError(() => new Error('Restore failed')));

    component.onTableAction({
      action: SystemTypeTableAction.Restore,
      params: INACTIVE_SYSTEM_TYPE,
    });

    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        detail: "No s'ha pogut restaurar el sistema d'informació.",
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
    onTableAction(event: ActionParams<SystemType>): void;
    reset(): void;
    restoreSelectedEntity(): void;
  } {
    fixture = TestBed.createComponent(SystemTypesList);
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
