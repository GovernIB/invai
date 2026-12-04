import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { PrimeIcons } from 'primeng/api';
import { Button } from 'primeng/button';
import { Tooltip } from 'primeng/tooltip';

/**
 * Toolbar button that unfolds or folds everything a listing folds (groups, long lists) at once.
 * It is projected into `app-section-actions` with `before-buttons`, before filters and columns.
 */
@Component({
  selector: 'app-expand-all-button',
  standalone: true,
  imports: [Button, Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex' },
  template: `
    <!-- Its name, not aria-pressed nor aria-expanded, tells what pressing it does next. -->
    <p-button
      styleClass="invai-table-toolbar-button"
      tooltipPosition="top"
      [ariaLabel]="label()"
      [disabled]="disabled()"
      [icon]="expanded() ? icons.ANGLE_DOUBLE_UP : icons.ANGLE_DOUBLE_DOWN"
      [outlined]="true"
      [pTooltip]="label()"
      (onClick)="toggleAll.emit()"
    />
  `,
})
export class ExpandAllButtonComponent {
  /** Whether everything the listing folds is unfolded, so pressing it folds it all. */
  expanded = input(false);
  /** Without anything to unfold, it is disabled. */
  disabled = input(false);
  expandLabel = input.required<string>();
  collapseLabel = input.required<string>();
  toggleAll = output<void>();

  protected readonly icons = PrimeIcons;
  protected readonly label = computed(() =>
    this.expanded() ? this.collapseLabel() : this.expandLabel(),
  );
}
