import { Signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of, throwError } from 'rxjs';

import { SpringPage } from '@models/page.model';
import { SoftDeleteStatus } from '@models/soft-delete-status.model';
import { ActionParams } from '@models/table.model';
import { Commission, CommissionType } from '../../commissions.model';
import { CommissionTableAction } from '../../components/commissions-table/commissions-table';
import { CommissionsService } from '../../services/commissions.service';
import { CommissionsList } from './commissions-list';
import {
  COMMISSIONS_LIST_RESOLVE_KEY,
  CommissionsListResolvedData,
} from './commissions-list.resolver';

const COMMISSION: Commission = {
  id: 1,
  name: 'Comissió tècnica',
  nameEs: 'Comisión técnica',
  expedientNumber: 'EXP-1',
  approvalDate: '2026-07-17',
  commissionType: CommissionType.TECNICA,
  deletedAt: null,
};
const INACTIVE_COMMISSION: Commission = { ...COMMISSION, deletedAt: '2026-07-22T08:00:00' };

describe('CommissionsList', () => {
  let fixture: ComponentFixture<CommissionsList>;
  let getAll: ReturnType<typeof vi.fn>;
  let getById: ReturnType<typeof vi.fn>;
  let reactivate: ReturnType<typeof vi.fn>;
  let routeData: CommissionsListResolvedData;

  beforeEach(async () => {
    getAll = vi.fn(() => of(page([COMMISSION])));
    getById = vi.fn(() => of(INACTIVE_COMMISSION));
    reactivate = vi.fn(() => of(COMMISSION));
    routeData = { page: page([COMMISSION]), pageLoadFailed: false };

    await TestBed.configureTestingModule({
      imports: [CommissionsList],
      providers: [
        MessageService,
        { provide: CommissionsService, useValue: { getAll, getById, reactivate } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: { [COMMISSIONS_LIST_RESOLVE_KEY]: routeData },
            },
          },
        },
      ],
    })
      .overrideComponent(CommissionsList, { set: { template: '' } })
      .compileComponents();
  });

  it('should consume the resolved commission page without requesting it again', () => {
    fixture = TestBed.createComponent(CommissionsList);
    fixture.detectChanges();

    expect(getAll).not.toHaveBeenCalled();
    expect(fixture.componentInstance.itemsList()).toEqual({
      items: [COMMISSION],
      total: 1,
    });
    expect(fixture.componentInstance.selectedFilters()).toBe(1);
  });

  it('should keep later searches in the component', () => {
    fixture = TestBed.createComponent(CommissionsList);
    fixture.detectChanges();

    (fixture.componentInstance as unknown as { onFilterSearch: () => void }).onFilterSearch();

    expect(getAll).toHaveBeenCalledWith({
      page: 0,
      size: 10,
      sort: undefined,
      name: undefined,
      nameEs: undefined,
      expedientNumber: undefined,
      approvalDateFrom: undefined,
      approvalDateTo: undefined,
      commissionType: undefined,
      statusId: SoftDeleteStatus.ACTIVE,
      search: undefined,
    });
  });

  it('sends the quick search as the back-end search', () => {
    vi.useFakeTimers();
    try {
      const list = createList();

      list.onQuickSearchChange(' EXP-42 ');
      vi.advanceTimersByTime(400);

      expect(getAll).toHaveBeenCalledWith(
        expect.objectContaining({ statusId: SoftDeleteStatus.ACTIVE, search: 'EXP-42' }),
      );
      expect(getAll.mock.lastCall?.[0]).not.toHaveProperty('quickSearch');
    } finally {
      vi.useRealTimers();
    }
  });

  it('restores an inactive commission from its table action and lists the active ones', () => {
    const list = createList();
    const add = vi.spyOn(TestBed.inject(MessageService), 'add');
    list.filtersForm.controls['status'].setValue(SoftDeleteStatus.INACTIVE);
    list.onFilterSearch();
    getAll.mockClear();

    list.onTableAction({ action: CommissionTableAction.Restore, params: INACTIVE_COMMISSION });

    expect(reactivate).toHaveBeenCalledWith(INACTIVE_COMMISSION.id);
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success', summary: 'Comissió restaurada' }),
    );
    expect(getAll).toHaveBeenCalledWith(
      expect.objectContaining({ page: 0, statusId: SoftDeleteStatus.ACTIVE }),
    );
  });

  it('restores an inactive commission from its read-only view and closes it', () => {
    const list = createList();

    list.onTableAction({ action: CommissionTableAction.View, params: INACTIVE_COMMISSION });
    expect(list.selectedEntityCanRestore()).toBe(true);

    list.restoreSelectedEntity();

    expect(reactivate).toHaveBeenCalledWith(INACTIVE_COMMISSION.id);
    expect(list.isDialogVisible()).toBe(false);
    expect(list.selectedEntityCanRestore()).toBe(false);
  });

  it('keeps the list and reports the error when the commission cannot be restored', () => {
    const list = createList();
    const add = vi.spyOn(TestBed.inject(MessageService), 'add');
    reactivate.mockReturnValueOnce(throwError(() => new Error('Restore failed')));

    list.onTableAction({ action: CommissionTableAction.Restore, params: INACTIVE_COMMISSION });

    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        detail: "No s'ha pogut restaurar la comissió informàtica.",
      }),
    );
    expect(getAll).not.toHaveBeenCalled();
    expect(list.isSaving()).toBe(false);
  });

  function createList(): {
    filtersForm: FormGroup;
    isDialogVisible: Signal<boolean>;
    isSaving: Signal<boolean>;
    selectedEntityCanRestore: Signal<boolean>;
    onFilterSearch(): void;
    onQuickSearchChange(value: string): void;
    onTableAction(event: ActionParams<Commission>): void;
    restoreSelectedEntity(): void;
  } {
    fixture = TestBed.createComponent(CommissionsList);
    fixture.detectChanges();
    return fixture.componentInstance as unknown as ReturnType<typeof createList>;
  }

  it('should omit statusId when all statuses are applied', () => {
    fixture = TestBed.createComponent(CommissionsList);
    fixture.detectChanges();
    const list = fixture.componentInstance as unknown as {
      filtersForm: FormGroup;
      onFilterSearch(): void;
    };

    list.filtersForm.controls['status'].setValue(null);
    list.onFilterSearch();

    expect(getAll).toHaveBeenCalledWith(
      expect.objectContaining({ statusId: undefined }),
    );
    expect(fixture.componentInstance.selectedFilters()).toBe(0);
  });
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
