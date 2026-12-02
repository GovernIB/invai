import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  LOCALE_ID,
  model,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { TableComponentBase } from '@shared/classes/table-component-base';
import { MenuItem, PrimeIcons } from 'primeng/api';
import { Button } from 'primeng/button';
import { Menu } from 'primeng/menu';
import { Skeleton } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';

import {
  ApplicationAttachment,
  ApplicationDocumentMimeType,
} from '../../../../application-documentation.model';
import { ApplicationAttachmentStateTag } from './application-attachment-state-tag';
import {
  APPLICATION_ATTACHMENTS_TEXTS,
  APPLICATION_DOCUMENTATION_TEXTS,
} from './application-documentation.i18n';
import { ApplicationDocumentationAction } from './application-documentation-table-action';
import {
  AttachmentRowGroupKeys,
  attachmentRowGroupKeys,
  documentationLabel,
  documentTypeIcon,
} from './application-documentation.utils';

// Group a row opens: its key, to fold it, the label it is shown with and, for a subgroup, whether
// it gathers the documents without a subcategory.
interface AttachmentGroupHeader {
  key: string;
  label: string;
  withoutSubcategory?: boolean;
}

// Groups a row belongs to, and the headers to show before it when it opens a group.
// `subgroupKey` is null for a document listed straight under its category.
interface AttachmentRowGroups {
  categoryKey: string;
  subgroupKey: string | null;
  category: AttachmentGroupHeader | null;
  subgroup: AttachmentGroupHeader | null;
}

// Attachments of an application, all of them on a single unpaginated table, grouped by category
// and, within it, by subcategory: the back-end sorts by both, and the list puts the categories in
// the order of the tabs of the application, so each group is contiguous and a header row opens it. Documents without a subcategory are listed straight under their category
// when they come first in it; when they follow a subcategory (the back-end database sorts a
// missing subcategory last), a "without subcategory" header opens them, so they are not read as
// part of that subcategory. Every group starts folded and is unfolded on demand, one by one or
// all at once; what is unfolded is kept while searching and sorting. Every attachment can be
// consulted and its current version downloaded; deleting one requires permission to manage the
// application. The document type is shown with an icon of its file format family, taken from the
// format catalog.
@Component({
  selector: 'app-application-attachments-table',
  standalone: true,
  imports: [ApplicationAttachmentStateTag, Button, Menu, Skeleton, TableModule],
  templateUrl: './application-attachments-table.html',
  styleUrls: [
    '../../../../../../shared/styles/development-maintenance-table.scss',
    './application-attachments-table.scss',
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplicationAttachmentsTable extends TableComponentBase<ApplicationAttachment> {
  isInitialLoading = input(false);
  canManage = input(false);
  // Catalog of file formats, to show the icon of each document type; until it is read, or if it
  // can't be, every type gets the generic file icon.
  mimeTypes = input<readonly ApplicationDocumentMimeType[]>([]);

  private readonly locale = inject(LOCALE_ID);
  protected readonly texts = APPLICATION_ATTACHMENTS_TEXTS;
  protected readonly common = APPLICATION_DOCUMENTATION_TEXTS;
  protected readonly icons = PrimeIcons;
  protected readonly Action = ApplicationDocumentationAction;
  protected readonly skeletonRows = Array.from({ length: this.PAGINATOR_ROWS });
  protected readonly isRefreshing = computed(() => this.isLoading() && !this.isInitialLoading());
  protected readonly selectedRow = signal<ApplicationAttachment | null>(null);
  protected readonly menuVisible = signal(false);
  protected readonly rowActions = computed(() => this.actionsFor(this.selectedRow()));
  // Groups the user has unfolded, by the keys of attachmentRowGroupKeys; any other group is folded.
  // The list owns them, as its toolbar unfolds or folds them all at once.
  expandedGroups = model<ReadonlySet<string>>(new Set());
  protected readonly rowGroups = computed(() => this.groupRows(this.value()));
  private readonly documentTypeIcons = computed(
    () => new Map(this.mimeTypes().map(({ id, mimeType }) => [id, documentTypeIcon(mimeType)])),
  );

  protected documentTypeIcon(mimeTypeId: number): string {
    return this.documentTypeIcons().get(mimeTypeId) ?? PrimeIcons.FILE;
  }

  protected toggleGroup(key: string): void {
    this.expandedGroups.update((expanded) => {
      const next = new Set(expanded);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }

  protected cellText(row: ApplicationAttachment, key: string): string {
    switch (key) {
      case 'mimeType':
        return row.mimeType?.name || '—';
      default: {
        const value = row[key as keyof ApplicationAttachment];
        return value == null || value === '' ? '—' : String(value);
      }
    }
  }

  protected openActionsMenu(event: Event, row: ApplicationAttachment, menu: Menu): void {
    this.selectedRow.set(row);
    menu.toggle(event);
  }

  // A row opens its category when the previous row is in another one, and opens its subgroup when
  // it has one and the previous row is not in it: that of its subcategory or, for a row without a
  // subcategory that follows one, the "without subcategory" subgroup of its category.
  private groupRows(rows: readonly ApplicationAttachment[]): Map<number, AttachmentRowGroups> {
    const keys = attachmentRowGroupKeys(rows);
    const groups = new Map<number, AttachmentRowGroups>();
    let previous: AttachmentRowGroupKeys | null = null;
    for (const row of rows) {
      const { categoryKey, subgroupKey } = keys.get(row.id)!;
      const opensCategory = categoryKey !== previous?.categoryKey;
      const opensSubgroup = subgroupKey !== null && subgroupKey !== previous?.subgroupKey;
      groups.set(row.id, {
        categoryKey,
        subgroupKey,
        category: opensCategory
          ? { key: categoryKey, label: documentationLabel(row.category, this.locale) }
          : null,
        subgroup: !opensSubgroup
          ? null
          : row.subcategory
            ? { key: subgroupKey, label: documentationLabel(row.subcategory, this.locale) }
            : { key: subgroupKey, label: this.texts.withoutSubcategory, withoutSubcategory: true },
      });
      previous = { categoryKey, subgroupKey };
    }
    return groups;
  }

  private actionsFor(row: ApplicationAttachment | null): MenuItem[] {
    if (!row) return [];
    return [
      this.action(this.common.view, PrimeIcons.EYE, ApplicationDocumentationAction.View),
      ...(row.currentAttachmentId == null
        ? []
        : [this.action(this.common.download, PrimeIcons.DOWNLOAD, ApplicationDocumentationAction.Download)]),
      ...(this.canManage()
        ? [this.action(this.common.delete, PrimeIcons.TRASH, ApplicationDocumentationAction.Delete)]
        : []),
    ];
  }

  private action(label: string, icon: string, action: ApplicationDocumentationAction): MenuItem {
    return {
      label,
      icon,
      command: () => {
        const row = this.selectedRow();
        if (row) this.onSelectedAction(action, row);
      },
    };
  }
}
