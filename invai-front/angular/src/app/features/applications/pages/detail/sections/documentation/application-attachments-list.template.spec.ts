import { LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DocumentCategoryCatalogService } from '@features/document-categories/services/document-category-catalog.service';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';

import {
  DOCUMENT_MIME_TYPES,
  DOCUMENT_STATUSES,
  documentationPage,
  documentRow,
} from '../../../../application-documentation.testing';
import { ApplicationDocumentMimeTypeCatalogService } from '../../../../services/application-document-mime-type-catalog.service';
import { ApplicationDocumentStatusCatalogService } from '../../../../services/application-document-status-catalog.service';
import { ApplicationDocumentationService } from '../../../../services/application-documentation.service';
import { ApplicationAttachmentsList } from './application-attachments-list';

class ResizeObserverMock implements ResizeObserver {
  disconnect(): void {}
  observe(): void {}
  unobserve(): void {}
}

globalThis.ResizeObserver ??= ResizeObserverMock;

const NORMATIVA = { id: 2, name: 'Normativa', nameEs: 'Normativa', parentId: null };

// As the back-end sorts them: by category, then by subcategory, the documents without one last.
const ROWS = [
  documentRow(),
  documentRow({ id: 2, title: 'Guia', subcategory: null }),
  documentRow({ id: 3, title: 'Protocol', category: NORMATIVA, subcategory: null }),
];

// The list as it is rendered, toolbar and table together: the button that unfolds or folds every
// group lives in the toolbar, before the table it acts on.
describe('ApplicationAttachmentsList rendered', () => {
  let fixture: ComponentFixture<ApplicationAttachmentsList>;
  const getAttachments = vi.fn();

  const root = () => fixture.nativeElement as HTMLElement;
  const toggleAll = () =>
    root().querySelector<HTMLButtonElement>(
      'button[aria-label="Desplega tots els grups d\'adjunts"], button[aria-label="Plega tots els grups d\'adjunts"]',
    );
  const documents = () => root().querySelectorAll('tbody tr.invai-table-consultable-row');
  const folded = () => root().querySelectorAll('.application-attachments-group__toggle[aria-expanded="false"]');

  async function render(initialPage = documentationPage(ROWS)): Promise<void> {
    fixture = TestBed.createComponent(ApplicationAttachmentsList);
    fixture.componentRef.setInput('applicationId', 1);
    fixture.componentRef.setInput('initialPage', initialPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function press(button: HTMLButtonElement): Promise<void> {
    button.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    getAttachments.mockReset().mockReturnValue(of(documentationPage(ROWS)));
    await TestBed.configureTestingModule({
      imports: [ApplicationAttachmentsList],
      providers: [
        MessageService,
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'ca' },
        { provide: ApplicationDocumentationService, useValue: { getAttachments } },
        { provide: DocumentCategoryCatalogService, useValue: { getActiveCategoryTree: () => of([]) } },
        { provide: ApplicationDocumentStatusCatalogService, useValue: { getAll: () => of(DOCUMENT_STATUSES) } },
        { provide: ApplicationDocumentMimeTypeCatalogService, useValue: { getAll: () => of(DOCUMENT_MIME_TYPES) } },
      ],
    }).compileComponents();
  });

  it('shows the toolbar and the table, with no paginator', async () => {
    await render();

    expect(root().querySelector('app-section-actions')).not.toBeNull();
    expect(root().querySelector("table[aria-label=\"Adjunts de l'aplicació\"]")).not.toBeNull();
    expect(root().querySelector('.p-paginator')).toBeNull();
  });

  it('unfolds every group from the toolbar and folds them all again, keeping its place', async () => {
    await render();
    const button = toggleAll()!;
    expect(button.closest('.section-actions__buttons')?.querySelector('button')).toBe(button);
    expect([button.getAttribute('aria-label'), button.disabled]).toEqual([
      "Desplega tots els grups d'adjunts",
      false,
    ]);
    expect(button.querySelector('.pi-angle-double-down')).not.toBeNull();
    expect(documents()).toHaveLength(0);

    await press(button);
    // The same button, renamed after what it does next.
    expect(toggleAll()).toBe(button);
    expect(button.getAttribute('aria-label')).toBe("Plega tots els grups d'adjunts");
    expect(button.querySelector('.pi-angle-double-up')).not.toBeNull();
    expect(documents()).toHaveLength(3);
    expect(folded()).toHaveLength(0);

    await press(button);
    expect(button.getAttribute('aria-label')).toBe("Desplega tots els grups d'adjunts");
    expect(documents()).toHaveLength(0);
  });

  it('unfolds the rest of the groups when only some of them are', async () => {
    await render();
    await press(root().querySelector<HTMLButtonElement>('.application-attachments-group__toggle')!);
    expect(toggleAll()?.getAttribute('aria-label')).toBe("Desplega tots els grups d'adjunts");

    await press(toggleAll()!);
    expect(documents()).toHaveLength(3);
    expect(toggleAll()?.getAttribute('aria-label')).toBe("Plega tots els grups d'adjunts");
  });

  it('offers no group to unfold when there is no attachment', async () => {
    await render(documentationPage([]));

    expect(toggleAll()?.disabled).toBe(true);
  });
});
