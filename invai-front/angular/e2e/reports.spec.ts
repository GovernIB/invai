import { readFile } from 'node:fs/promises';

import type { Locator, Page, Request, TestInfo } from '@playwright/test';

import { expect, test } from './support/application.fixture';
import type { DisposableApplication } from './support/application.fixture';
import {
  activeCatalogItem,
  assignAuthorized,
  assignResponsible,
  authorizationTypes,
  createExternalPerson,
  fullName,
  responsibleTypes,
  setApplicationUnit,
} from './support/application-responsibles';
import type { PersonRecord, ResponsibleType } from './support/application-responsibles';
import type { CleanupRegistry } from './support/cleanup-registry';
import { uniqueToken } from './support/data';
import {
  apiUrl,
  expectApiJsonResponse,
  expectJsonResponse,
  failApiRequest,
  waitForApiResponse,
} from './support/http';
import {
  EMPTY_RESULTS,
  RESET_BUTTON,
  SEARCH_BUTTON,
  waitForInitialLoader,
} from './support/maintenance-resources';

const REPORTS_ROUTE = '/informes';
const REPORT_API = '/invaiback/api/report/application';
const REPORT_PAGE_API = `${REPORT_API}/all`;
const REPORT_COLUMNS_API = `${REPORT_API}/columns`;
const REPORT_EXPORT_API = `${REPORT_API}/export`;
const ADM_UNIT_API = '/invaiback/api/adm-unit';
const PERSON_SEARCH_API = '/invaiback/api/person/database-search';
const APPLICATION_API = '/invaiback/api/application';
const FILTERS_BUTTON = 'Mostra o amaga els filtres';
const QUICK_SEARCH = "Cerca ràpida d'aplicacions a l'informe";
const EXPORT_BUTTON = "Exporta l'informe a CSV";
const ACTIVE_STATUS_ID = '1';

// The columns the report opens with (reports.columns.ts), in the order the back-end lists them.
// Estat is among them, but it stays hidden while the status filter is applied, as in every list.
const DEFAULT_COLUMN_KEYS = [
  'code',
  'prefix',
  'name',
  'category',
  'field',
  'admUnit',
  'responsibles',
  'systems',
  'databases',
  'technologies',
];

// A unit of DIR3CAIB in the local copy (see administrative-units.spec.ts).
const UNIT = {
  code: 'A04027006',
  name: "Direcció General d'Agricultura, Ramaderia i Desenvolupament Rural",
};

interface ReportColumn {
  key: string;
  name: string;
}

interface ReportPage {
  content: Array<{ id: number; code: string }>;
  totalElements: number;
}

function waitForReportPage(page: Page, matches: (params: URLSearchParams) => boolean) {
  return waitForApiResponse(page, 'GET', REPORT_PAGE_API, (url) => matches(url.searchParams));
}

function reportTable(page: Page): Locator {
  return page.locator('app-reports-table');
}

function reportRow(page: Page, code: string): Locator {
  return reportTable(page).locator('tbody tr').filter({ hasText: code });
}

function chips(page: Page): Locator {
  return page.getByRole('group', { name: 'Filtres aplicats' }).getByRole('listitem');
}

async function openReport(page: Page): Promise<{ columns: ReportColumn[]; firstPage: ReportPage }> {
  const firstPageResponse = waitForReportPage(
    page,
    (params) =>
      params.getAll('statusIds').join() === ACTIVE_STATUS_ID &&
      params.get('page') === '0' &&
      params.get('size') === '10' &&
      !params.has('sort') &&
      !params.has('quickSearch'),
  );
  const columnsResponse = waitForApiResponse(page, 'GET', REPORT_COLUMNS_API);
  await page.goto(REPORTS_ROUTE);
  await waitForInitialLoader(page);
  const firstPage = await expectJsonResponse<ReportPage>(await firstPageResponse);
  const columns = await expectJsonResponse<ReportColumn[]>(await columnsResponse);
  await expect(
    page.getByRole('heading', { level: 1, name: "Informe d'aplicacions" }),
  ).toBeVisible();
  return { columns, firstPage };
}

// Picks a unit in the autocomplete of the administrative units, as the user types its code.
async function chooseUnit(page: Page, code: string, label: string): Promise<void> {
  const suggestions = waitForApiResponse(
    page,
    'GET',
    ADM_UNIT_API,
    (url) => url.searchParams.get('search') === code,
  );
  await page.locator('#reports-filter-admUnitCodes').pressSequentially(code);
  await expectJsonResponse(await suggestions);
  await page.getByRole('option', { name: label, exact: true }).click();
}

// Picks a person in the autocomplete of the responsibles or the authorized people, by their surname.
async function choosePerson(
  page: Page,
  key: 'responsibleIds' | 'authorizedPersonIds',
  person: PersonRecord,
): Promise<void> {
  const suggestions = waitForApiResponse(
    page,
    'GET',
    PERSON_SEARCH_API,
    (url) => url.searchParams.get('search') === person.lastName,
  );
  await page.locator(`#reports-filter-${key}`).pressSequentially(person.lastName);
  await expectJsonResponse(await suggestions);
  // A chip of a person already chosen in another filter is an option with the same name too.
  await page
    .locator('.p-autocomplete-overlay')
    .getByRole('option', { name: fullName(person), exact: true })
    .click();
}

// Opens the selector of a catalog of the filters, such as the categories. While its options load
// it shows a spinner and ignores clicks; the catalogs of a panel of "Més filtres" start loading when
// the panel is first opened, so a click right after opening it did nothing.
async function openCatalog(page: Page, key: string): Promise<Locator> {
  const select = page
    .locator('p-multiselect')
    .filter({ has: page.locator(`#reports-filter-${key}`) });
  await expect(select.locator('.p-multiselect-loading-icon')).toHaveCount(0);
  // Its arrow: in the middle of the box may be the chip of a chosen option, with its remove icon.
  await select.locator('.p-multiselect-dropdown').click();
  const overlay = page.locator('.p-multiselect-overlay');
  await expect(overlay.getByRole('option').first()).toBeVisible();
  return overlay;
}

// Closes the open catalog selector. Right after it opens or an option is ticked, an Escape or a click
// outside it can be lost and leave it open, so Escape is pressed until it closes.
async function closeCatalog(page: Page): Promise<void> {
  const overlay = page.locator('.p-multiselect-overlay');
  await expect(async () => {
    await page.keyboard.press('Escape');
    await expect(overlay).toBeHidden({ timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
}

// Ticks or unticks an option of a catalog selector and closes it.
async function toggleCatalogOption(page: Page, key: string, option: string): Promise<void> {
  const overlay = await openCatalog(page, key);
  await overlay.getByRole('option', { name: option, exact: true }).click();
  await closeCatalog(page);
}

// A person of their own for the application, responsible for it and authorized in it, so the
// people filters find this application alone.
async function seedPerson(
  page: Page,
  cleanup: CleanupRegistry,
  testInfo: TestInfo,
  application: DisposableApplication,
): Promise<{ person: PersonRecord; type: ResponsibleType }> {
  const [types, authorizations, company] = await Promise.all([
    responsibleTypes(page),
    authorizationTypes(page),
    activeCatalogItem(page, '/invaiback/api/company'),
  ]);
  const type = types.find((candidate) => !candidate.requiresPersonalCaib);
  if (!type) throw new Error('No responsible type is open to external people');
  const person = await createExternalPerson(page, cleanup, testInfo, company, 'Informe');
  await assignResponsible(page, application, person, type);
  await assignAuthorized(page, application, person, [authorizations[0]]);
  return { person, type };
}

function exportRequests(page: Page): Request[] {
  const requests: Request[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === REPORT_EXPORT_API) {
      requests.push(request);
    }
  });
  return requests;
}

test('opens on the active applications with the filters shown and the default columns', async ({
  page,
}) => {
  const { columns, firstPage } = await openReport(page);

  // Filtering is what a report starts with, so the panel is open.
  await expect(page.getByRole('heading', { name: 'Cercador' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: `${FILTERS_BUTTON} (1 filtre aplicat)` }),
  ).toBeVisible();
  await expect(chips(page)).toHaveText(['Estat: Actiu']);

  // The headers are the back-end's, in its order.
  await expect(reportTable(page).locator('thead th .invai-table-header-label')).toHaveText(
    columns.filter(({ key }) => DEFAULT_COLUMN_KEYS.includes(key)).map(({ name }) => name),
  );
  expect(firstPage.content.length).toBeGreaterThan(0);
  await expect(reportRow(page, firstPage.content[0].code).first()).toBeVisible();

  // Without the status every application is listed, and the status column shows which is which.
  const everyStatus = waitForReportPage(page, (params) => !params.has('statusIds'));
  await page.getByRole('button', { name: 'Treu el filtre Estat: Actiu' }).click();
  await expectJsonResponse(await everyStatus);
  await expect(chips(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: FILTERS_BUTTON, exact: true })).toBeVisible();
  await expect(
    reportTable(page).getByRole('columnheader', { name: 'Estat', exact: true }),
  ).toBeVisible();
});

test('finds an application by its name, shows its row as the CSV would and opens it', async ({
  page,
  disposableApplication: application,
}) => {
  test.setTimeout(150_000);
  await setApplicationUnit(page, application, UNIT.code);
  await openReport(page);

  await page.locator('#reports-filter-applicationName').fill(application.name);
  const filtered = waitForReportPage(
    page,
    (params) =>
      params.get('applicationName') === application.name &&
      params.getAll('statusIds').join() === ACTIVE_STATUS_ID,
  );
  await page.getByRole('button', { name: SEARCH_BUTTON }).click();
  const found = await expectJsonResponse<ReportPage>(await filtered);
  expect(found.content.map(({ id }) => id)).toEqual([application.id]);

  const row = reportRow(page, application.code);
  await expect(reportTable(page).locator('tbody tr')).toHaveCount(1);
  // The unit is read from DIR3CAIB by its code, so the row shows its name.
  for (const text of [application.prefix, application.name, UNIT.name]) {
    await expect(row).toContainText(text);
  }
  await expect(chips(page)).toHaveText([`Nom de l'aplicació: ${application.name}`, 'Estat: Actiu']);
  await expect(
    page.getByRole('button', { name: `${FILTERS_BUTTON} (2 filtres aplicats)` }),
  ).toBeVisible();

  await row.click();
  await expect(page).toHaveURL(new RegExp(`/aplicacions/${application.id}/general$`));
});

// The form keeps the chosen option, so the request carries its code and the chip its name. With a
// `value` in the option, PrimeNG kept only the code: the request said admUnitCodes=undefined.
test('filters by an administrative unit chosen in its autocomplete', async ({
  page,
  disposableApplication: application,
}) => {
  test.setTimeout(150_000);
  await setApplicationUnit(page, application, UNIT.code);
  await openReport(page);

  await page.locator('#reports-filter-applicationName').fill(application.name);
  await chooseUnit(page, UNIT.code, `${UNIT.name} (${UNIT.code})`);
  const filtered = waitForReportPage(
    page,
    (params) =>
      params.get('applicationName') === application.name &&
      params.getAll('admUnitCodes').join() === UNIT.code,
  );
  await page.getByRole('button', { name: SEARCH_BUTTON }).click();
  const found = await expectJsonResponse<ReportPage>(await filtered);
  expect(found.content.map(({ id }) => id)).toEqual([application.id]);
  await expect(chips(page)).toHaveText([
    `Nom de l'aplicació: ${application.name}`,
    `Unitats administratives: ${UNIT.name} (${UNIT.code})`,
    'Estat: Actiu',
  ]);

  // Taking the unit out searches again with the rest of the filters.
  const withoutUnit = waitForReportPage(
    page,
    (params) => params.get('applicationName') === application.name && !params.has('admUnitCodes'),
  );
  await page
    .getByRole('button', {
      name: `Treu el filtre Unitats administratives: ${UNIT.name} (${UNIT.code})`,
    })
    .click();
  await expectJsonResponse(await withoutUnit);
  await expect(chips(page)).toHaveText([`Nom de l'aplicació: ${application.name}`, 'Estat: Actiu']);
  await expect(reportRow(page, application.code)).toBeVisible();
});

// The person is the application's own, so the people filters alone find it. With a `value` in the
// option, as with the units, the request said responsibleIds=undefined.
test('filters by a responsible and an authorized person chosen in their autocompletes', async ({
  page,
  cleanupRegistry,
  disposableApplication: application,
}, testInfo) => {
  test.setTimeout(150_000);
  const { person, type } = await seedPerson(page, cleanupRegistry, testInfo, application);
  const name = fullName(person);
  await openReport(page);

  await choosePerson(page, 'responsibleIds', person);
  const byResponsible = waitForReportPage(
    page,
    (params) =>
      params.getAll('responsibleIds').join() === String(person.id) &&
      params.getAll('statusIds').join() === ACTIVE_STATUS_ID,
  );
  await page.getByRole('button', { name: SEARCH_BUTTON }).click();
  const found = await expectJsonResponse<ReportPage>(await byResponsible);
  expect(found.content.map(({ id }) => id)).toEqual([application.id]);
  await expect(chips(page)).toHaveText([`Responsables: ${name}`, 'Estat: Actiu']);
  // The responsibles column says who is responsible and for what, its fields as the CSV joins them.
  await expect(reportRow(page, application.code)).toContainText(
    `${type.name} - ${person.firstName} - ${person.lastName} - ${person.email}`,
  );

  // The authorized people are filtered in the panel of the responsibles, under "Més filtres".
  await page.getByRole('button', { name: /Més filtres$/ }).click();
  const responsibles = page.getByRole('button', { name: /^Responsables i autoritzats/ });
  await responsibles.click();
  await expect(responsibles).toHaveAttribute('aria-expanded', 'true');
  await choosePerson(page, 'authorizedPersonIds', person);
  await expect(responsibles).toContainText('1 filtre aplicat');
  const byBoth = waitForReportPage(
    page,
    (params) =>
      params.getAll('responsibleIds').join() === String(person.id) &&
      params.getAll('authorizedPersonIds').join() === String(person.id),
  );
  await page.getByRole('button', { name: SEARCH_BUTTON }).click();
  expect((await expectJsonResponse<ReportPage>(await byBoth)).content.map(({ id }) => id)).toEqual([
    application.id,
  ]);
  await expect(chips(page)).toHaveText([
    `Responsables: ${name}`,
    'Estat: Actiu',
    `Autoritzats: ${name}`,
  ]);

  // Taking the responsible out searches again by the authorized person alone.
  const byAuthorized = waitForReportPage(
    page,
    (params) =>
      !params.has('responsibleIds') &&
      params.getAll('authorizedPersonIds').join() === String(person.id),
  );
  await page.getByRole('button', { name: `Treu el filtre Responsables: ${name}` }).click();
  expect(
    (await expectJsonResponse<ReportPage>(await byAuthorized)).content.map(({ id }) => id),
  ).toEqual([application.id]);
  await expect(chips(page)).toHaveText(['Estat: Actiu', `Autoritzats: ${name}`]);

  // Without the person search, the text of the panel finds them by their email.
  await page.getByRole('button', { name: RESET_BUTTON }).click();
  await expect(chips(page)).toHaveText(['Estat: Actiu']);
  await page.locator('#reports-filter-responsibleSearch').fill(person.email);
  const byText = waitForReportPage(
    page,
    (params) => params.get('responsibleSearch') === person.email,
  );
  await page.getByRole('button', { name: SEARCH_BUTTON }).click();
  expect((await expectJsonResponse<ReportPage>(await byText)).content.map(({ id }) => id)).toEqual([
    application.id,
  ]);
  await expect(chips(page)).toHaveText([
    'Estat: Actiu',
    `Responsable (nom o correu): ${person.email}`,
  ]);
});

test('filters by a catalog of the application and by its incomplete data', async ({
  page,
  disposableApplication: application,
}) => {
  test.setTimeout(150_000);
  const { category } = await expectApiJsonResponse<{ category: { id: number; name: string } }>(
    await page.request.get(apiUrl(page, `${APPLICATION_API}/${application.id}`)),
    `GET ${APPLICATION_API}/${application.id}`,
  );
  await openReport(page);
  await page.locator('#reports-filter-applicationName').fill(application.name);

  // Another category leaves the application out.
  const categories = await openCatalog(page, 'categoryIds');
  const other = (
    await categories.getByRole('option').filter({ hasNotText: category.name }).first().innerText()
  ).trim();
  await closeCatalog(page);
  await toggleCatalogOption(page, 'categoryIds', other);
  const byOther = waitForReportPage(
    page,
    (params) =>
      params.get('applicationName') === application.name &&
      params.getAll('categoryIds').length === 1,
  );
  await page.getByRole('button', { name: SEARCH_BUTTON }).click();
  expect((await expectJsonResponse<ReportPage>(await byOther)).totalElements).toBe(0);
  await expect(reportTable(page)).toContainText(EMPTY_RESULTS);
  await expect(chips(page)).toHaveText([
    `Nom de l'aplicació: ${application.name}`,
    `Categories: ${other}`,
    'Estat: Actiu',
  ]);

  // Its own category finds it.
  await toggleCatalogOption(page, 'categoryIds', other);
  await toggleCatalogOption(page, 'categoryIds', category.name);
  const byCategory = waitForReportPage(
    page,
    (params) =>
      params.get('applicationName') === application.name &&
      params.getAll('categoryIds').join() === String(category.id),
  );
  await page.getByRole('button', { name: SEARCH_BUTTON }).click();
  expect(
    (await expectJsonResponse<ReportPage>(await byCategory)).content.map(({ id }) => id),
  ).toEqual([application.id]);
  await expect(chips(page)).toHaveText([
    `Nom de l'aplicació: ${application.name}`,
    `Categories: ${category.name}`,
    'Estat: Actiu',
  ]);

  // A new application has none of the data of its tabs, so it is among the incomplete ones.
  await page.getByRole('switch', { name: 'Dades incompletes' }).click();
  const incomplete = waitForReportPage(
    page,
    (params) =>
      params.get('applicationName') === application.name && params.get('incomplete') === 'true',
  );
  await page.getByRole('button', { name: SEARCH_BUTTON }).click();
  expect(
    (await expectJsonResponse<ReportPage>(await incomplete)).content.map(({ id }) => id),
  ).toEqual([application.id]);
  await expect(chips(page)).toHaveText([
    `Nom de l'aplicació: ${application.name}`,
    'Dades incompletes',
    `Categories: ${category.name}`,
    'Estat: Actiu',
  ]);
});

// The inactive applications that earlier runs leave fill several pages once the status is out.
test('pages through every application and changes the rows per page', async ({ page }) => {
  await openReport(page);
  const everyStatus = waitForReportPage(
    page,
    (params) => !params.has('statusIds') && params.get('page') === '0',
  );
  await page.getByRole('button', { name: 'Treu el filtre Estat: Actiu' }).click();
  const { totalElements: total } = await expectJsonResponse<ReportPage>(await everyStatus);
  expect(total, 'The report needs more than 20 applications to page').toBeGreaterThan(20);
  const paginator = reportTable(page).locator('.p-paginator');
  const rows = reportTable(page).locator('tbody tr');
  await expect(paginator).toContainText(`Mostrant 1 a 10 de ${total} registres`);

  const second = waitForReportPage(
    page,
    (params) =>
      !params.has('statusIds') && params.get('page') === '1' && params.get('size') === '10',
  );
  await paginator.getByRole('button', { name: 'Pàgina següent' }).click();
  const secondPage = await expectJsonResponse<ReportPage>(await second);
  await expect(paginator).toContainText(`Mostrant 11 a 20 de ${total} registres`);
  await expect(rows).toHaveCount(secondPage.content.length);
  await expect(rows.first()).toContainText(secondPage.content[0].code);

  const larger = waitForReportPage(
    page,
    (params) => !params.has('statusIds') && params.get('size') === '20',
  );
  await paginator.getByRole('combobox', { name: 'Files per pàgina' }).click();
  await page.getByRole('option', { name: '20', exact: true }).click();
  const largerPage = await expectJsonResponse<ReportPage>(await larger);
  expect(largerPage.content).toHaveLength(20);
  await expect(rows).toHaveCount(20);
});

test('searches quickly, sorts, changes the columns and exports what is on screen', async ({
  page,
  disposableApplication: application,
}) => {
  test.setTimeout(150_000);
  const { columns } = await openReport(page);
  const technologies = columns.find(({ key }) => key === 'technologies')!.name;

  const quick = waitForReportPage(page, (params) => params.get('quickSearch') === application.code);
  await page.getByRole('textbox', { name: QUICK_SEARCH }).fill(application.code);
  const found = await expectJsonResponse<ReportPage>(await quick);
  expect(found.content.map(({ id }) => id)).toContain(application.id);
  const row = reportRow(page, application.code);
  await expect(row).toBeVisible();

  const sorted = waitForReportPage(
    page,
    (params) => params.get('quickSearch') === application.code && params.get('sort') === 'name,asc',
  );
  await reportTable(page).getByRole('columnheader', { name: 'Nom', exact: true }).click();
  await expectJsonResponse(await sorted);

  // The description is offered in the column selector and takes its place after the name; a default
  // column taken out there leaves the table.
  await page.locator('app-section-actions .p-multiselect').first().click();
  const columnsPanel = page.locator('.p-multiselect-overlay');
  await columnsPanel.getByRole('option', { name: 'Descripció', exact: true }).click();
  await columnsPanel.getByRole('option', { name: technologies, exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(columnsPanel).toBeHidden();
  await expect(reportTable(page).locator('thead th .invai-table-header-label').nth(3)).toHaveText(
    'Descripció',
  );
  await expect(
    reportTable(page).getByRole('columnheader', { name: technologies, exact: true }),
  ).toHaveCount(0);
  await expect(row).toContainText('Created by the disposable Playwright fixture');

  const exportRequest = page.waitForRequest(
    (request) =>
      request.method() === 'POST' && new URL(request.url()).pathname === REPORT_EXPORT_API,
  );
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: EXPORT_BUTTON }).click();

  const request = await exportRequest;
  expect(new URL(request.url()).searchParams.get('sort')).toBe('name,asc');
  expect(request.postDataJSON()).toEqual({
    filters: { quickSearch: application.code, statusIds: [1] },
    columns: [
      'code',
      'prefix',
      'name',
      'description',
      'category',
      'field',
      'admUnit',
      'responsibles',
      'systems',
      'databases',
    ],
  });
  const file = await download;
  expect(await file.failure()).toBeNull();
  expect(file.suggestedFilename()).toMatch(/\.csv$/);
  const csv = await readFile(await file.path(), 'utf-8');
  expect(csv).toContain('Descripció');
  expect(csv).not.toContain(technologies);
  expect(csv).toContain(application.code);
  expect(csv).toContain(application.name);
});

test('filters by the tabs of the application under Més filtres', async ({ page }, testInfo) => {
  const token = `E2E-NO-DOC-${uniqueToken(testInfo)}`;
  const exports = exportRequests(page);
  await openReport(page);

  await page.getByRole('button', { name: /Més filtres$/ }).click();
  await expect(page.getByRole('heading', { name: 'Més filtres' })).toBeVisible();
  const documentation = page.getByRole('button', { name: /^Documentació/ });
  await documentation.click();
  await expect(documentation).toHaveAttribute('aria-expanded', 'true');

  // The catalogs of a panel load when it is first opened.
  await openCatalog(page, 'documentStatusIds');
  await page.keyboard.press('Escape');

  await page.locator('#reports-filter-documentSearch').fill(token);
  await expect(documentation).toContainText('1 filtre aplicat');

  const filtered = waitForReportPage(page, (params) => params.get('documentSearch') === token);
  await page.getByRole('button', { name: SEARCH_BUTTON }).click();
  const found = await expectJsonResponse<ReportPage>(await filtered);
  expect(found.totalElements).toBe(0);
  await expect(reportTable(page)).toContainText(EMPTY_RESULTS);
  // The chips follow the panels: the status closes the filters of the application.
  await expect(chips(page)).toHaveText(['Estat: Actiu', `Títol del document: ${token}`]);
  await expect(
    page.getByRole('button', { name: `${FILTERS_BUTTON} (2 filtres aplicats)` }),
  ).toBeVisible();

  // Nothing to export: the report says so and asks the server for nothing.
  await page.getByRole('button', { name: EXPORT_BUTTON }).click();
  await expect(
    page.getByText('No hi ha cap aplicació per exportar amb els filtres aplicats.'),
  ).toBeVisible();
  expect(exports).toHaveLength(0);

  const reset = waitForReportPage(
    page,
    (params) =>
      !params.has('documentSearch') && params.getAll('statusIds').join() === ACTIVE_STATUS_ID,
  );
  await page.getByRole('button', { name: RESET_BUTTON }).click();
  await expectJsonResponse(await reset);
  await expect(chips(page)).toHaveText(['Estat: Actiu']);
  await expect(page.locator('#reports-filter-documentSearch')).toHaveValue('');
});

test('tells when the report or its export cannot be loaded', async ({ page }, testInfo) => {
  const token = `E2E${uniqueToken(testInfo)}`;
  await openReport(page);

  const failedPage = await failApiRequest(
    page,
    'GET',
    REPORT_PAGE_API,
    { status: 500, json: { error: 'Error intern', message: 'E2E' } },
    { matchesUrl: (url) => url.searchParams.get('quickSearch') === token },
  );
  await page.getByRole('textbox', { name: QUICK_SEARCH }).fill(token);
  await expect.poll(() => failedPage.hits.length).toBe(1);
  await expect(page.getByText("No s'ha pogut carregar l'informe.")).toBeVisible();
  await expect(reportTable(page)).toContainText(EMPTY_RESULTS);

  const recovered = waitForReportPage(page, (params) => !params.has('quickSearch'));
  await page.getByRole('button', { name: 'Neteja la cerca ràpida' }).click();
  await expectJsonResponse(await recovered);
  await expect(reportTable(page).locator('tbody tr').first()).not.toContainText(EMPTY_RESULTS);

  const failedExport = await failApiRequest(page, 'POST', REPORT_EXPORT_API, {
    status: 500,
    json: { error: 'Error intern', message: 'E2E' },
  });
  await page.getByRole('button', { name: EXPORT_BUTTON }).click();
  await expect.poll(() => failedExport.hits.length).toBe(1);
  await expect(page.getByText("No s'ha pogut exportar l'informe.")).toBeVisible();
  await expect(page.getByRole('button', { name: EXPORT_BUTTON })).toBeEnabled();
});

test('the sidebar opens the applications report', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await waitForInitialLoader(page);

  await page.getByRole('link', { name: 'Informes', exact: true }).first().click();
  await expect(page).toHaveURL(new RegExp(`${REPORTS_ROUTE}$`));
  await expect(
    page.getByRole('heading', { level: 1, name: "Informe d'aplicacions" }),
  ).toBeVisible();
});
