import { KeyLabel } from '@models/table.model';

export const APPLICATION_DOCUMENTATION_TITLE_MAX_LENGTH = 150;
export const APPLICATION_ATTACHMENT_VERSION_MAX_LENGTH = 20;
// Largest file the back-end accepts for a document version.
export const APPLICATION_ATTACHMENT_MAX_FILE_BYTES = 5 * 1024 * 1024;
// Longest values the back-end accepts for a link.
export const APPLICATION_LINK_TITLE_MAX_LENGTH = 250;
export const APPLICATION_LINK_DESCRIPTION_MAX_LENGTH = 1000;
export const APPLICATION_LINK_URL_MAX_LENGTH = 500;
// Limits the back-end sets on the sending of documents by e-mail.
export const APPLICATION_EMAIL_MAX_RECIPIENTS = 20;
export const APPLICATION_EMAIL_RECIPIENT_MAX_LENGTH = 320;
export const APPLICATION_EMAIL_SUBJECT_MAX_LENGTH = 250;
export const APPLICATION_EMAIL_MESSAGE_MAX_LENGTH = 4000;
// Largest total size of the files attached to one e-mail.
export const APPLICATION_EMAIL_MAX_ATTACHMENTS_BYTES = 15 * 1024 * 1024;

// The attachments are listed grouped by category and, within it, by subcategory, so the back-end
// always sorts by both before the column the user chose; documents without a subcategory come
// first in their category. Those two keys are therefore not offered as columns.
export const APPLICATION_ATTACHMENTS_GROUP_SORT: readonly string[] = ['category,asc', 'subcategory,asc'];
// Categories that file the documents of a tab of the application, by their Catalan name in the
// INV_DOCUMENT_CATEGORY table, in the order of the tabs (application-detail.ts): the "Sistemes i
// BD" tab files them under two. The back-end sorts the categories by name; the attachments listing
// and the category selects of the documentation show these first, in this order, and any other
// after them, by name. A category has no code, so it is matched by name, ignoring case and accents.
export const APPLICATION_ATTACHMENTS_TAB_CATEGORIES: readonly string[] = [
  'General',
  'Responsables',
  'Sistemes',
  'Base de dades',
  'Desenvolupament',
  'Accessibilitat',
  'Seguretat',
  'Dades',
  'Integracions',
];
// The attachments are folded into their groups instead of paginated, so they are all read in one
// page of the back-end, as large as the other listings read whole.
export const APPLICATION_ATTACHMENTS_LISTING_SIZE = 1000;

export const APPLICATION_ATTACHMENTS_COLUMNS: KeyLabel[] = [
  {
    key: 'title',
    label: $localize`:@@applicationAttachmentsColumnTitle:Nom`,
    sortBy: 'title',
    minWidth: '14rem',
    wrap: true,
    maxWidth: '24rem',
  },
  {
    key: 'mimeType',
    label: $localize`:@@applicationAttachmentsColumnDocumentType:Tipus doc.`,
    sortBy: 'mimeType',
    minWidth: '7rem',
  },
  {
    key: 'versionLabel',
    label: $localize`:@@applicationAttachmentsColumnVersion:Versió`,
    sortBy: 'versionLabel',
    minWidth: '6rem',
  },
  {
    // Not `status`: the search base hides that key, kept for the deactivation state of entities.
    key: 'state',
    label: $localize`:@@applicationAttachmentsColumnState:Estat`,
    sortBy: 'status',
    minWidth: '8rem',
  },
];

export const APPLICATION_LINKS_COLUMNS: KeyLabel[] = [
  {
    key: 'title',
    label: $localize`:@@applicationLinksColumnTitle:Títol`,
    sortBy: 'title',
    minWidth: '12rem',
    wrap: true,
    maxWidth: '24rem',
  },
  {
    key: 'description',
    label: $localize`:@@applicationLinksColumnDescription:Descripció`,
    sortBy: 'description',
    minWidth: '14rem',
    wrap: true,
    maxWidth: '32rem',
  },
  {
    key: 'category',
    label: $localize`:@@applicationLinksColumnCategory:Categoria`,
    sortBy: 'category',
    minWidth: '9rem',
    wrap: true,
    maxWidth: '24rem',
  },
  {
    key: 'url',
    label: $localize`:@@applicationLinksColumnUrl:URL`,
    sortBy: 'url',
    minWidth: '14rem',
    wrap: true,
    maxWidth: '24rem',
  },
];
