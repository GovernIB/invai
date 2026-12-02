import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActionParams } from '@models/table.model';
import { MenuItem } from 'primeng/api';

import { ApplicationAttachment, ApplicationLink } from '../../../../application-documentation.model';
import {
  DOCUMENT_MIME_TYPES,
  DOCUMENT_STATUSES,
  documentRow,
} from '../../../../application-documentation.testing';
import { ApplicationAttachmentsTable } from './application-attachments-table';
import {
  APPLICATION_ATTACHMENTS_COLUMNS,
  APPLICATION_LINKS_COLUMNS,
} from './application-documentation.constants';
import { ApplicationDocumentationAction } from './application-documentation-table-action';
import { ApplicationLinksTable } from './application-links-table';

class ResizeObserverMock implements ResizeObserver {
  disconnect(): void {}
  observe(): void {}
  unobserve(): void {}
}

globalThis.ResizeObserver ??= ResizeObserverMock;

const attachment = (id: number, title: string, statusIndex: number): ApplicationAttachment =>
  documentRow({
    id,
    title,
    subcategory: null,
    versionLabel: '1.0',
    status: DOCUMENT_STATUSES[statusIndex],
  });

const MANUALS = { id: 11, name: 'Manuals', nameEs: 'Manuales', parentId: 1 };
const NORMATIVA = { id: 2, name: 'Normativa', nameEs: 'Normativa', parentId: null };

const LINK: ApplicationLink = {
  id: 9,
  title: 'Swagger',
  description: null,
  category: { id: 9, name: 'Integracions', nameEs: 'Integraciones', parentId: null },
  url: 'https://swagger.io',
  deletedAt: null,
};

@Component({
  imports: [ApplicationAttachmentsTable, ApplicationLinksTable],
  template: `
    <app-application-attachments-table
      [(expandedGroups)]="expandedGroups"
      [canManage]="canManage()"
      [columns]="attachmentColumns"
      [itemsList]="{ items: page(), total: page().length }"
      [mimeTypes]="mimeTypes"
      (onSelectAction)="actions.push($event)"
    />
    <app-application-links-table
      [canManage]="canManage()"
      [columns]="linkColumns"
      [itemsList]="{ items: [link], total: 1 }"
      (onSelectAction)="actions.push($event)"
    />
  `,
})
class HostComponent {
  readonly attachmentColumns = APPLICATION_ATTACHMENTS_COLUMNS;
  readonly linkColumns = APPLICATION_LINKS_COLUMNS;
  // As the back-end sorts them: by category, then by subcategory, the documents without one last.
  readonly attachments = [
    { ...attachment(1, 'Manual', 0), subcategory: MANUALS },
    { ...attachment(2, 'Guia', 1), mimeType: { id: 3, name: 'Word' } },
    { ...attachment(3, 'Protocol', 2), category: NORMATIVA, mimeType: null, currentAttachmentId: null },
  ];
  readonly page = signal(this.attachments);
  readonly mimeTypes = DOCUMENT_MIME_TYPES;
  readonly link = LINK;
  readonly canManage = signal(true);
  readonly expandedGroups = signal<ReadonlySet<string>>(new Set());
  readonly actions: ActionParams<ApplicationAttachment | ApplicationLink>[] = [];
  readonly attachmentsTable = viewChild.required(ApplicationAttachmentsTable);
  readonly linksTable = viewChild.required(ApplicationLinksTable);
}

describe('Application documentation tables', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const ATTACHMENTS = "table[aria-label=\"Adjunts de l'aplicació\"]";
  const root = () => fixture.nativeElement as HTMLElement;
  // Each row of the attachments body: a group header by its button, a document by its first cell.
  const attachmentRows = () =>
    [...root().querySelectorAll(`${ATTACHMENTS} tbody tr`)].map((row) =>
      row.classList.contains('application-attachments-group')
        ? `[${row.querySelector('button')?.textContent?.replace(/\s+/g, ' ').trim()}]`
        : row.querySelector('td')?.textContent?.trim(),
    );
  const groupToggle = (label: string) =>
    [...root().querySelectorAll<HTMLButtonElement>(`${ATTACHMENTS} .application-attachments-group__toggle`)].find(
      (button) => button.textContent?.includes(label),
    )!;
  function menu(button: string, table: 'attachmentsTable' | 'linksTable'): MenuItem[] {
    root().querySelector<HTMLButtonElement>(`button[aria-label="${button}"]`)!.click();
    fixture.detectChanges();
    return (host[table]() as unknown as { rowActions: () => MenuItem[] }).rowActions();
  }
  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }
  // The groups start folded: unfold them all, the subgroups each category shows included.
  async function expandAll(): Promise<void> {
    let folded: HTMLButtonElement | null;
    while ((folded = root().querySelector(`${ATTACHMENTS} .application-attachments-group__toggle[aria-expanded="false"]`))) {
      folded.click();
      await render();
    }
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    await render();
  });

  it('shows each attachment with the labels of its catalogs and a coloured state tag', async () => {
    await expandAll();
    const rows = [...root().querySelectorAll(`${ATTACHMENTS} tbody tr.invai-table-consultable-row`)];
    expect([...rows[0].querySelectorAll('td')].map((cell) => cell.textContent?.trim())).toEqual([
      'Manual',
      'PDF',
      '1.0',
      'Vigent',
      '',
    ]);
    expect(rows[2].querySelectorAll('td')[1].textContent?.trim()).toBe('—');
    // The column of the documents and their groups is their name.
    expect(root().querySelector(`${ATTACHMENTS} thead th`)?.textContent?.trim()).toBe('Nom');
    // The type is named, after a decorative icon of its file format family taken from the catalog;
    // a document without a current version has no type nor icon.
    const typeIcons = rows.map((row) => row.querySelectorAll('td')[1].querySelector('.pi'));
    expect(typeIcons.map((icon) => icon?.className ?? null)).toEqual([
      'pi pi-file-pdf',
      'pi pi-file-word',
      null,
    ]);
    expect(typeIcons[0]?.getAttribute('aria-hidden')).toBe('true');
    // A document is no longer filed under a section.
    expect(root().querySelector("table[aria-label=\"Adjunts de l'aplicació\"] thead")?.textContent).not.toContain('Secció');
    expect(rows.map((row) => row.querySelector('.p-tag')?.className)).toEqual([
      expect.stringContaining('invai-status-tag--active'),
      expect.stringContaining('application-attachment-state-tag--review'),
      expect.stringContaining('application-attachment-state-tag--obsolete'),
    ]);
    for (const table of root().querySelectorAll('p-table')) {
      expect(table.classList).toContain('p-datatable-striped');
    }
  });

  it('groups the attachments under a header for their category and for their subcategory', async () => {
    await expandAll();
    // The documents without a subcategory that follow one are gathered under their own header.
    expect(attachmentRows()).toEqual([
      '[Categoria: Tècnica]',
      '[Subcategoria: Manuals]',
      'Manual',
      '[Sense subcategoria]',
      'Guia',
      '[Categoria: Normativa]',
      'Protocol',
    ]);
    const header = root().querySelector(`${ATTACHMENTS} tbody tr.application-attachments-group th`)!;
    expect([header.getAttribute('scope'), header.getAttribute('colspan')]).toEqual(['rowgroup', '5']);
    expect(groupToggle('Tècnica').type).toBe('button');
    // The documents are indented under their group; those of a subcategory, further.
    const documents = [...root().querySelectorAll(`${ATTACHMENTS} tbody tr.invai-table-consultable-row`)];
    expect(documents.map((row) => row.classList.contains('application-attachments-row--in-subcategory'))).toEqual([
      true,
      true,
      false,
    ]);
    expect(documents[0].querySelector('td')?.classList).toContain('application-attachments-cell--first');
  });

  it('lists the documents without a subcategory straight under their category when they come first', async () => {
    // A search may leave out the documents of the subcategories.
    host.page.set(host.attachments.slice(1));
    await render();
    await expandAll();
    expect(attachmentRows()).toEqual(['[Categoria: Tècnica]', 'Guia', '[Categoria: Normativa]', 'Protocol']);

    host.page.set([{ ...host.attachments[1], id: 4, title: 'Annex', subcategory: MANUALS }, host.attachments[0]]);
    await render();
    await expandAll();
    expect(attachmentRows()).toEqual(['[Categoria: Tècnica]', '[Subcategoria: Manuals]', 'Annex', 'Manual']);
  });

  it('lists every attachment it is given, with no paginator', () => {
    const attachments = root().querySelector('app-application-attachments-table')!;

    expect(attachments.querySelector('.p-paginator')).toBeNull();
  });

  it('unfolds the groups its owner says and tells it which one the user toggles', async () => {
    host.expandedGroups.set(
      new Set(['category-1', 'subcategory-11', 'without-subcategory-1', 'category-2']),
    );
    await render();
    expect(attachmentRows()).toEqual([
      '[Categoria: Tècnica]',
      '[Subcategoria: Manuals]',
      'Manual',
      '[Sense subcategoria]',
      'Guia',
      '[Categoria: Normativa]',
      'Protocol',
    ]);

    groupToggle('Normativa').click();
    await render();
    expect([...host.expandedGroups()]).toEqual(['category-1', 'subcategory-11', 'without-subcategory-1']);
    expect(attachmentRows()).not.toContain('Protocol');
  });

  it('starts with every group folded and unfolds them one level at a time, saying so', async () => {
    expect(attachmentRows()).toEqual(['[Categoria: Tècnica]', '[Categoria: Normativa]']);
    expect(groupToggle('Tècnica').getAttribute('aria-expanded')).toBe('false');
    const folder = (label: string) => groupToggle(label).querySelector('.pi-folder, .pi-folder-open')?.className;
    expect(folder('Tècnica')).toBe('pi pi-folder');

    // A category shows its subgroups, folded too.
    groupToggle('Tècnica').click();
    await render();
    expect(groupToggle('Tècnica').getAttribute('aria-expanded')).toBe('true');
    expect(attachmentRows()).toEqual([
      '[Categoria: Tècnica]',
      '[Subcategoria: Manuals]',
      '[Sense subcategoria]',
      '[Categoria: Normativa]',
    ]);
    expect(groupToggle('Manuals').getAttribute('aria-expanded')).toBe('false');
    // Subgroups show a folder too, open while they are unfolded.
    expect([folder('Tècnica'), folder('Manuals'), folder('Sense subcategoria')]).toEqual([
      'pi pi-folder-open',
      'pi pi-folder',
      'pi pi-folder',
    ]);

    groupToggle('Manuals').click();
    await render();
    groupToggle('Sense subcategoria').click();
    await render();
    expect(groupToggle('Sense subcategoria').getAttribute('aria-expanded')).toBe('true');
    expect(folder('Manuals')).toBe('pi pi-folder-open');
    expect(attachmentRows()).toEqual([
      '[Categoria: Tècnica]',
      '[Subcategoria: Manuals]',
      'Manual',
      '[Sense subcategoria]',
      'Guia',
      '[Categoria: Normativa]',
    ]);

    // Folding a category hides its subgroups, which keep their state for when it is unfolded.
    groupToggle('Tècnica').click();
    await render();
    expect(attachmentRows()).toEqual(['[Categoria: Tècnica]', '[Categoria: Normativa]']);
    groupToggle('Tècnica').click();
    await render();
    expect(attachmentRows()).toContain('Guia');
    groupToggle('Manuals').click();
    await render();
    expect(groupToggle('Manuals').getAttribute('aria-expanded')).toBe('false');
    expect(attachmentRows()).not.toContain('Manual');
  });

  it('opens each URL in a new tab and says so', () => {
    const link = root().querySelector<HTMLAnchorElement>('a[href="https://swagger.io"]')!;

    expect([link.target, link.rel, link.textContent?.trim()]).toEqual([
      '_blank',
      'noopener noreferrer',
      "https://swagger.io (s'obre en una pestanya nova)",
    ]);
  });

  it('names the category of a link as the back-end does, in its own column', () => {
    const table = root().querySelector('table[aria-label="Enllaços de l\'aplicació"]')!;

    expect(table.querySelector('thead')?.textContent).toContain('Categoria');
    expect(table.querySelector('tbody tr')?.textContent).toContain('Integracions');
  });

  it('offers deleting only with permission to manage the application', async () => {
    await expandAll();
    expect(menu("Accions de l'adjunt «Guia»", 'attachmentsTable').map(({ label }) => label)).toEqual([
      'Consulta',
      'Descarrega',
      'Elimina',
    ]);
    expect(menu("Accions de l'enllaç «Swagger»", 'linksTable').map(({ label }) => label)).toEqual([
      'Consulta',
      'Elimina',
    ]);

    host.canManage.set(false);
    await render();

    expect(menu("Accions de l'adjunt «Guia»", 'attachmentsTable').map(({ label }) => label)).toEqual([
      'Consulta',
      'Descarrega',
    ]);
    expect(menu("Accions de l'enllaç «Swagger»", 'linksTable').map(({ label }) => label)).toEqual([
      'Consulta',
    ]);
  });

  it('offers downloading only a document with a current version', async () => {
    await expandAll();
    expect(menu("Accions de l'adjunt «Protocol»", 'attachmentsTable').map(({ label }) => label)).toEqual([
      'Consulta',
      'Elimina',
    ]);
  });

  it('emits the chosen action and consults a row on a single click', async () => {
    await expandAll();
    menu("Accions de l'adjunt «Guia»", 'attachmentsTable')[1].command?.({} as never);
    root()
      .querySelector("table[aria-label=\"Enllaços de l'aplicació\"] tbody tr")!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(host.actions).toEqual([
      { action: ApplicationDocumentationAction.Download, params: host.attachments[1] },
      { action: ApplicationDocumentationAction.View, params: LINK },
    ]);
  });
});
