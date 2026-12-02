import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { StatusTagComponent } from '@components/status-tag/status-tag.component';
import { APPLICATION_STATUS_LABELS } from '@features/applications/applications.constants';
import { ApplicationStatus } from '@features/applications/applications.model';
import { APPLICATION_TABLE_LABELS } from '@features/applications/components/applications-table/applications-table.i18n';
import { TableComponentBase } from '@shared/classes/table-component-base';
import { MenuItem, PrimeIcons } from 'primeng/api';
import { Button } from 'primeng/button';
import { Menu } from 'primeng/menu';
import { Skeleton } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';

import { ReportCell, ReportTableRow } from '../../reports.model';

export enum ReportTableAction {
  View = 1,
}

/**
 * Read-only report table, one row per application. A row is consultable: a click, Enter or its
 * menu open the application. Paging and sorting belong to the page, which asks the server.
 */
@Component({
  selector: 'app-reports-table',
  standalone: true,
  imports: [Button, Menu, Skeleton, StatusTagComponent, TableModule],
  templateUrl: './reports-table.html',
  styleUrls: [
    '../../../../shared/styles/development-maintenance-table.scss',
    './reports-table.scss',
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsTable extends TableComponentBase<ReportTableRow> {
  first = input(0);
  isInitialLoading = input(false);

  private readonly selectedRow = signal<ReportTableRow | null>(null);

  protected readonly icons = PrimeIcons;
  protected readonly labels = APPLICATION_TABLE_LABELS;
  protected readonly menuVisible = signal(false);
  protected readonly selectedRowId = computed(() => this.selectedRow()?.id);
  protected readonly rowActions = computed<MenuItem[]>(() => [
    {
      label: this.labels.view,
      icon: PrimeIcons.EYE,
      command: () => this.emitRowAction(ReportTableAction.View),
    },
  ]);
  protected readonly ReportTableAction = ReportTableAction;
  protected readonly activeStatus = ApplicationStatus.ACTIVE;
  protected readonly skeletonRows = Array.from({ length: this.PAGINATOR_ROWS });
  protected readonly isRefreshing = computed(() => this.isLoading() && !this.isInitialLoading());

  protected cell(row: ReportTableRow, key: string): ReportCell {
    return row.cells[key] ?? { kind: 'text', text: '' };
  }

  protected statusLabel(status: ApplicationStatus | null): string {
    return status ? APPLICATION_STATUS_LABELS[status] : '';
  }

  protected openActionsMenu(event: Event, row: ReportTableRow, menu: Menu): void {
    this.selectedRow.set(row);
    menu.toggle(event);
  }

  private emitRowAction(action: ReportTableAction): void {
    const row = this.selectedRow();
    if (row) this.onSelectedAction(action, row);
  }
}
