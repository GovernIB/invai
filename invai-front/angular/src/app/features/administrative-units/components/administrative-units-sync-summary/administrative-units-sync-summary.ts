import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { StatusTagComponent } from '@components/status-tag/status-tag.component';
import { PrimeIcons } from 'primeng/api';
import { Button } from 'primeng/button';

import { ADMINISTRATIVE_UNIT_SYNC_RESULT_LABELS } from '../../administrative-units-sync.constants';
import {
  AdministrativeUnitSync,
  AdministrativeUnitSyncResult,
} from '../../administrative-units.model';
import { ADMINISTRATIVE_UNITS_SYNC_TEXTS } from '../../pages/sync/administrative-units-sync.i18n';
import { ADMINISTRATIVE_UNITS_SYNC_SUMMARY_TEXTS } from './administrative-units-sync-summary.i18n';

/**
 * Above the list of units: what the synchronization with DIR3CAIB is, why it matters, when the last
 * run was and a button to launch one. The owner runs it (the icon spins meanwhile) and shows it to
 * INV_SUPER only, as the back-end does with the synchronization.
 */
@Component({
  selector: 'app-administrative-units-sync-summary',
  standalone: true,
  imports: [Button, DatePipe, StatusTagComponent],
  template: `
    <section
      class="administrative-units-sync-summary"
      aria-labelledby="administrative-units-sync-summary-title"
    >
      <div class="administrative-units-sync-summary__header">
        <h2 id="administrative-units-sync-summary-title">{{ texts.title }}</h2>
        <p-button
          type="button"
          [icon]="icons.SYNC"
          [label]="synchronizing() ? texts.synchronizing : texts.synchronize"
          [loading]="synchronizing()"
          [loadingIcon]="icons.SYNC"
          [disabled]="synchronizing()"
          [outlined]="true"
          (onClick)="synchronize.emit()"
        />
      </div>
      <span class="sr-only" role="status">{{ synchronizing() ? texts.progress : '' }}</span>
      <p>{{ summaryTexts.what }}</p>
      <p>{{ summaryTexts.why }}</p>
      <p class="administrative-units-sync-summary__last">
        @if (last(); as sync) {
          <!-- &ngsp; keeps a real space between the parts, read and copied as a sentence. -->
          <span class="administrative-units-sync-summary__label">{{ texts.lastSync }}:</span>&ngsp;
          <time [attr.datetime]="sync.startedAt">{{
            sync.startedAt | date: dateTimeFormat
          }}</time>&ngsp;
          <app-status-tag [active]="sync.result === okResult" [label]="resultLabel()" />
        } @else if (loadFailed()) {
          {{ texts.lastLoadError }}
        } @else {
          {{ texts.noSync }}
        }
      </p>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .administrative-units-sync-summary {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      min-width: 0;
      padding: 1rem 1.25rem;
      font-size: 0.875rem;
      color: var(--p-text-color);
      background: var(--p-surface-50);
      border: 1px solid var(--p-surface-200);
      border-radius: var(--p-border-radius-md, 0.375rem);

      h2 {
        margin: 0;
        font-size: 1.125rem;
        font-weight: 600;
      }

      p {
        margin: 0;
        max-width: 80ch;
      }
    }

    .administrative-units-sync-summary__header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem 1rem;
    }

    .administrative-units-sync-summary__last {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.25rem 0.5rem;
    }

    .administrative-units-sync-summary__label {
      font-weight: 600;
    }

    /* The label already says it is running: no need to spin for those who reduce motion. */
    @media (prefers-reduced-motion: reduce) {
      :host ::ng-deep .p-button-loading-icon.pi-spin {
        animation: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdministrativeUnitsSyncSummary {
  /** The last run, whatever its result; `null` when none has run or it could not be read. */
  last = input<AdministrativeUnitSync | null>(null);
  loadFailed = input(false);
  /** A run launched from here is in progress. */
  synchronizing = input(false);
  /** The user asks for a run. */
  synchronize = output<void>();

  protected readonly texts = ADMINISTRATIVE_UNITS_SYNC_TEXTS;
  protected readonly summaryTexts = ADMINISTRATIVE_UNITS_SYNC_SUMMARY_TEXTS;
  protected readonly icons = PrimeIcons;
  protected readonly okResult = AdministrativeUnitSyncResult.OK;
  protected readonly dateTimeFormat = 'dd/MM/yyyy HH:mm';
  // A result the back-end adds later is shown as it comes.
  protected readonly resultLabel = computed(() => {
    const result = this.last()?.result;
    return result ? (ADMINISTRATIVE_UNIT_SYNC_RESULT_LABELS[result] ?? result) : '';
  });
}
