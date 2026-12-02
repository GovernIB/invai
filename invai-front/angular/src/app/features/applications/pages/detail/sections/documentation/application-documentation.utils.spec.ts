import { documentRow } from '../../../../application-documentation.testing';
import {
  attachmentGroupKeys,
  attachmentRowGroupKeys,
  documentTypeIcon,
  sortAttachmentsByTab,
  sortCategoryOptionsByTab,
} from './application-documentation.utils';

describe('documentTypeIcon', () => {
  // Every MIME type of the INV_LKUP_MIME_TYPE catalog, with the icon of its family.
  it.each([
    ['application/pdf', 'pi pi-file-pdf'],
    ['application/msword', 'pi pi-file-word'],
    ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'pi pi-file-word'],
    ['application/vnd.oasis.opendocument.text', 'pi pi-file-word'],
    ['application/rtf', 'pi pi-file-word'],
    ['application/vnd.ms-excel', 'pi pi-file-excel'],
    ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'pi pi-file-excel'],
    ['application/vnd.oasis.opendocument.spreadsheet', 'pi pi-file-excel'],
    ['text/csv', 'pi pi-file-excel'],
    ['application/vnd.ms-powerpoint', 'pi pi-desktop'],
    ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'pi pi-desktop'],
    ['application/vnd.oasis.opendocument.presentation', 'pi pi-desktop'],
    ['text/plain', 'pi pi-file'],
    ['application/xml', 'pi pi-code'],
    ['application/json', 'pi pi-code'],
    ['image/png', 'pi pi-image'],
    ['image/jpeg', 'pi pi-image'],
    ['application/zip', 'pi pi-box'],
  ])('shows %s with %s', (mimeType, icon) => {
    expect(documentTypeIcon(mimeType)).toBe(icon);
  });

  it('ignores the case of the MIME type and gives any other format the generic file icon', () => {
    expect(documentTypeIcon('Application/PDF')).toBe('pi pi-file-pdf');
    expect(documentTypeIcon('application/octet-stream')).toBe('pi pi-file');
    expect(documentTypeIcon(null)).toBe('pi pi-file');
  });
});

describe('attachmentRowGroupKeys', () => {
  const NORMATIVA = { id: 2, name: 'Normativa', nameEs: 'Normativa', parentId: null };
  // As the back-end sorts them: by category, then by subcategory, the documents without one last.
  const ROWS = [
    documentRow({ id: 1, subcategory: null }),
    documentRow({ id: 2 }),
    documentRow({ id: 3, subcategory: null }),
    documentRow({ id: 4, subcategory: null }),
    documentRow({ id: 5, category: NORMATIVA, subcategory: null }),
  ];

  it('files a document under its subcategory, or its category until a subcategory comes', () => {
    expect([...attachmentRowGroupKeys(ROWS)]).toEqual([
      [1, { categoryKey: 'category-1', subgroupKey: null }],
      [2, { categoryKey: 'category-1', subgroupKey: 'subcategory-11' }],
      [3, { categoryKey: 'category-1', subgroupKey: 'without-subcategory-1' }],
      [4, { categoryKey: 'category-1', subgroupKey: 'without-subcategory-1' }],
      [5, { categoryKey: 'category-2', subgroupKey: null }],
    ]);
  });

  it('gathers every group listed, subgroups included, once each', () => {
    expect([...attachmentGroupKeys(ROWS)]).toEqual([
      'category-1',
      'subcategory-11',
      'without-subcategory-1',
      'category-2',
    ]);
    expect(attachmentGroupKeys([]).size).toBe(0);
  });
});

describe('sortAttachmentsByTab', () => {
  const category = (id: number, name: string | null) => ({ id, name, nameEs: name, parentId: null });
  const GENERAL = category(17, 'General');
  const SYSTEMS = category(19, 'Sistemes');
  const DATABASES = category(20, 'Base de dades');
  const ACCESSIBILITY = category(22, 'Accessibilitat');
  const SECURITY = category(23, 'Seguretat');
  const HELP = category(37, 'Ajuda');
  const MANUALS = category(55, 'Manuals');
  const UNNAMED = category(60, null);
  // As the back-end sorts them: by the name of the category, then by subcategory.
  const ROWS = [
    documentRow({ id: 1, category: ACCESSIBILITY, subcategory: null }),
    documentRow({ id: 2, category: HELP, subcategory: null }),
    documentRow({ id: 3, category: DATABASES, subcategory: null }),
    documentRow({ id: 4, category: GENERAL, subcategory: { ...MANUALS, id: 171, parentId: 17 } }),
    documentRow({ id: 5, category: GENERAL, subcategory: null }),
    documentRow({ id: 6, category: MANUALS, subcategory: null }),
    documentRow({ id: 7, category: SECURITY, subcategory: null }),
    documentRow({ id: 8, category: SYSTEMS, subcategory: null }),
    documentRow({ id: 9, category: UNNAMED, subcategory: null }),
  ];

  it('lists the categories in the order of the tabs and any other after them, as the back-end sorts them', () => {
    expect(sortAttachmentsByTab(ROWS).map(({ id }) => id)).toEqual([4, 5, 8, 3, 1, 7, 2, 6, 9]);
  });

  it('keeps the order of the back-end within a category, so its subgroups stay as they are', () => {
    const sorted = sortAttachmentsByTab(ROWS);

    expect(sorted.filter(({ category }) => category === GENERAL).map(({ id }) => id)).toEqual([4, 5]);
    expect([...attachmentRowGroupKeys(sorted)].find(([id]) => id === 5)?.[1]).toEqual({
      categoryKey: 'category-17',
      subgroupKey: 'without-subcategory-17',
    });
  });

  it('matches the category of a tab ignoring case, accents and surrounding blanks', () => {
    const rows = [
      documentRow({ id: 1, category: category(1, ' SEGURETAT ') }),
      documentRow({ id: 2, category: category(2, 'Accessibilitat') }),
      documentRow({ id: 3, category: category(3, 'sistemès') }),
    ];

    expect(sortAttachmentsByTab(rows).map(({ id }) => id)).toEqual([3, 2, 1]);
  });

  it('does not change the rows it is given', () => {
    const rows = [...ROWS];

    sortAttachmentsByTab(rows);

    expect(rows).toEqual(ROWS);
  });
});

describe('sortCategoryOptionsByTab', () => {
  it('offers the categories of the tabs first, in their order, and any other after them as they came', () => {
    const options = [
      { id: 22, label: 'Accessibilitat' },
      { id: 37, label: 'Ajuda' },
      { id: 20, label: 'Base de dades' },
      { id: 24, label: 'Dades' },
      { id: 21, label: 'Desenvolupament' },
      { id: 17, label: 'General' },
      { id: 25, label: 'Integracions' },
      { id: 55, label: 'Manuals' },
      { id: 18, label: 'Responsables' },
      { id: 23, label: 'Seguretat' },
      { id: 19, label: 'Sistemes' },
    ];

    expect(sortCategoryOptionsByTab(options).map(({ label }) => label)).toEqual([
      'General',
      'Responsables',
      'Sistemes',
      'Base de dades',
      'Desenvolupament',
      'Accessibilitat',
      'Seguretat',
      'Dades',
      'Integracions',
      'Ajuda',
      'Manuals',
    ]);
    expect(options[0].label).toBe('Accessibilitat');
  });
});
