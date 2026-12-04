import { localizedName, LocalizedName } from '@shared/utils/localized-name.utils';
import { PrimeIcons } from 'primeng/api';

import {
  ApplicationAttachment,
  ApplicationDocumentFile,
  ApplicationDocumentMimeType,
} from '../../../../application-documentation.model';
import {
  applicationAttachmentFileRejection,
  fileExtensionOf,
} from '../../../../forms/application-documentation-form.factory';
import { APPLICATION_ATTACHMENTS_TAB_CATEGORIES } from './application-documentation.constants';
import { APPLICATION_DOCUMENTATION_TEXTS } from './application-documentation.i18n';

// Option of a select built from the document-status catalog.
export interface ApplicationDocumentationOption {
  value: number;
  label: string;
}

// Name of a catalog entry or category in the language of the page, or a dash when missing.
export function documentationLabel(entry: LocalizedName | null | undefined, locale: string): string {
  return entry ? localizedName(entry, locale) : '—';
}

// Document type of a file as the back-end will name it: the label of its format when the
// extension is accepted, otherwise the extension in upper case.
export function documentTypeOf(
  fileName: string,
  mimeTypes: readonly ApplicationDocumentMimeType[],
): string {
  const extension = fileExtensionOf(fileName);
  if (!extension) return '—';
  return mimeTypes.find((item) => item.extension === extension)?.name ?? extension.toUpperCase();
}

const foldCategoryName = (name: string): string =>
  name.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();

const TAB_CATEGORY_RANKS = new Map(
  APPLICATION_ATTACHMENTS_TAB_CATEGORIES.map((name, rank) => [foldCategoryName(name), rank]),
);

// Position of a category among the tabs of the application, by its Catalan name; any other
// category comes after them all.
function tabCategoryRank(name: string | null): number {
  return (name == null ? undefined : TAB_CATEGORY_RANKS.get(foldCategoryName(name)))
    ?? TAB_CATEGORY_RANKS.size;
}

// Documents of the attachments listing with their categories in the order of the tabs of the
// application, and any other category after them; within a category, and among the other
// categories, they keep the order of the back-end, so each group stays contiguous and sorted.
export function sortAttachmentsByTab(
  rows: readonly ApplicationAttachment[],
): ApplicationAttachment[] {
  const rank = ({ category }: ApplicationAttachment) => tabCategoryRank(category.name);
  return [...rows].sort((left, right) => rank(left) - rank(right));
}

// Options of a category select, from the category catalog, which labels them with their Catalan
// name: the categories of the tabs of the application first, in their order, and any other after
// them, in the order they came in (by name). Their subcategories keep their own order.
export function sortCategoryOptionsByTab<T extends { label: string }>(options: readonly T[]): T[] {
  return [...options].sort((left, right) => tabCategoryRank(left.label) - tabCategoryRank(right.label));
}

// Groups a document of the attachments listing belongs to: its category and, unless it is listed
// straight under it, its subgroup.
export interface AttachmentRowGroupKeys {
  categoryKey: string;
  subgroupKey: string | null;
}

// Groups of each document of the attachments listing, by its id, given the order the back-end
// sorts them in (by category, then by subcategory, a missing subcategory last). A document with a
// subcategory is in the subgroup of that subcategory. One without a subcategory is listed straight
// under its category when it comes first in it, and in the "without subcategory" subgroup of its
// category when it follows a subcategory, so it is not read as part of it.
export function attachmentRowGroupKeys(
  rows: readonly ApplicationAttachment[],
): Map<number, AttachmentRowGroupKeys> {
  const groups = new Map<number, AttachmentRowGroupKeys>();
  let previous: AttachmentRowGroupKeys | undefined;
  for (const row of rows) {
    const categoryKey = `category-${row.category.id}`;
    const inSubgroup = previous?.categoryKey === categoryKey && previous.subgroupKey !== null;
    const subgroupKey = row.subcategory
      ? `subcategory-${row.subcategory.id}`
      : inSubgroup
        ? `without-subcategory-${row.category.id}`
        : null;
    const keys: AttachmentRowGroupKeys = { categoryKey, subgroupKey };
    groups.set(row.id, keys);
    previous = keys;
  }
  return groups;
}

// Every group of the attachments listing, subgroups included.
export function attachmentGroupKeys(rows: readonly ApplicationAttachment[]): ReadonlySet<string> {
  const keys = new Set<string>();
  for (const { categoryKey, subgroupKey } of attachmentRowGroupKeys(rows).values()) {
    keys.add(categoryKey);
    if (subgroupKey) keys.add(subgroupKey);
  }
  return keys;
}

// Icon of each family of file formats, chosen by MIME type: the identifiers of the format catalog
// may differ between environments and its names are labels. The catalog holds PDF, the word
// processor, spreadsheet and presentation formats of Microsoft Office and OpenDocument, RTF, plain
// text, CSV, XML, JSON, PNG, JPEG and ZIP; any other format gets the generic file icon.
const DOCUMENT_TYPE_ICONS: readonly (readonly [RegExp, string])[] = [
  [/^application\/pdf$/, PrimeIcons.FILE_PDF],
  [
    /^application\/(msword|rtf|vnd\.openxmlformats-officedocument\.wordprocessingml\.|vnd\.oasis\.opendocument\.text)/,
    PrimeIcons.FILE_WORD,
  ],
  [
    /^(application\/(vnd\.ms-excel|vnd\.openxmlformats-officedocument\.spreadsheetml\.|vnd\.oasis\.opendocument\.spreadsheet)|text\/csv$)/,
    PrimeIcons.FILE_EXCEL,
  ],
  [
    /^application\/(vnd\.ms-powerpoint|vnd\.openxmlformats-officedocument\.presentationml\.|vnd\.oasis\.opendocument\.presentation)/,
    PrimeIcons.DESKTOP,
  ],
  [/^image\//, PrimeIcons.IMAGE],
  [/^(application|text)\/(xml|json)$/, PrimeIcons.CODE],
  [/^application\/(zip|x-zip-compressed)$/, PrimeIcons.BOX],
];

// Icon that represents a file format, for its MIME type.
export function documentTypeIcon(mimeType: string | null | undefined): string {
  if (!mimeType) return PrimeIcons.FILE;
  const type = mimeType.toLowerCase();
  return DOCUMENT_TYPE_ICONS.find(([pattern]) => pattern.test(type))?.[1] ?? PrimeIcons.FILE;
}

// A file refused by a picker, with the reason to announce. `attempt` tells apart two refusals of
// the same file, so that each one is announced again.
export interface ApplicationDocumentFileRejection {
  message: string;
  attempt: number;
}

// Message that explains why a picked file is refused, or null when the back-end accepts it.
export function documentFileRejectionMessage(
  file: File,
  mimeTypes: readonly ApplicationDocumentMimeType[],
): string | null {
  const rejection = applicationAttachmentFileRejection(file, mimeTypes.map(({ extension }) => extension));
  if (rejection === 'fileTooLarge') return APPLICATION_DOCUMENTATION_TEXTS.fileTooLargeRejected(file.name);
  if (rejection === 'fileType') return APPLICATION_DOCUMENTATION_TEXTS.fileTypeRejected(file.name);
  return null;
}

// Hands a version file to the browser to be saved with its own name.
export function saveDocumentFile({ blob, fileName }: ApplicationDocumentFile): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url));
}
