import type { Locator, Page, Response } from '@playwright/test';

import { expect, test } from './support/application.fixture';
import { setApplicationUnit } from './support/application-responsibles';
import { uniqueToken } from './support/data';
import { expectJsonResponse, failApiRequest, waitForApiResponse } from './support/http';
import {
  EMPTY_RESULTS,
  RESET_BUTTON,
  SEARCH_BUTTON,
  showFilters,
  waitForInitialLoader,
} from './support/maintenance-resources';
import { dialogFooterButton, selectRowAction } from './support/ui';

const LIST_ROUTE = '/manteniments/unitats-organiques';
const SYNC_ROUTE = `${LIST_ROUTE}/sincronitzacio`;
const ADM_UNIT_API = '/invaiback/api/adm-unit';
// The e2e user is INV_SUPER, who gets the whole tree of units (unpaged) instead of a page.
const TREE_API = `${ADM_UNIT_API}/tree`;
const SYNC_API = `${ADM_UNIT_API}/sync`;
const LAST_SYNC_API = `${SYNC_API}/last`;
const FILTERS_BUTTON = 'Mostra o amaga els filtres';
const SEARCH_INPUT = '#administrative-units-filter-search';

// Units of DIR3CAIB in the local copy. A synchronization that renames or moves them breaks these
// tests, as with any other reference data (see COVERAGE.md).
const ROOT = { code: 'A04003003', name: 'Govern de les Illes Balears' };
const DEPARTMENT = { code: 'A04026949', name: "Conselleria d'Agricultura, Pesca i Medi Natural" };
const UNIT = {
  code: 'A04027006',
  name: "Direcció General d'Agricultura, Ramaderia i Desenvolupament Rural",
  version: 2,
  level: 3,
};
const SECRETARIAT = {
  code: 'A04027054',
  name: "Secretaria General d'Agricultura, Pesca i Medi Natural",
};
// "Agricultura" finds the department and two of its units, so the tree has two levels.
const TREE_SEARCH = 'Agricultura';
// "ABAQUA" finds a valid unit and an extinct one with the same acronym.
const STATE_SEARCH = 'ABAQUA';
const VALID_ABAQUA = 'A04013559';
const EXTINCT_ABAQUA = 'A04003690';
// The extinct ABAQUA hangs from an old department, extinct too.
const EXTINCT_ABAQUA_UNIT = {
  code: EXTINCT_ABAQUA,
  name: "Agència Balear de L'Aigua i la Qualitat Ambiental (ABAQUA)",
  level: 3,
  department: { code: 'A04003009', name: "Conselleria D'Agricultura, Medi Ambient i Territori" },
};
// A unit with no applications of its own, so the disposable application is its only one.
const QUIET_UNIT = { code: 'A04013549', name: 'Fundació Jardí Botànic de Sóller' };

interface UnitTreeNode {
  code: string;
  name: string;
  children: UnitTreeNode[];
}

interface UnitTree {
  admUnit: UnitTreeNode[];
}

// Every code of the tree, each unit before the ones below it.
function treeCodes(tree: UnitTree): string[] {
  const codes: string[] = [];
  const visit = (node: UnitTreeNode): void => {
    codes.push(node.code);
    node.children.forEach(visit);
  };
  tree.admUnit.forEach(visit);
  return codes;
}

interface SyncRun {
  id: number;
  type: 'MANUAL' | 'AUTOMATED';
  startedAt: string;
  finishedAt: string | null;
  result: 'RUNNING' | 'OK' | 'KO';
  failureReason: string | null;
  addedCount: number | null;
  modifiedCount: number | null;
  removedCount: number | null;
  executedBy: string | null;
}

interface ApplicationsPage {
  content: Array<{ id: number }>;
  totalElements: number;
}

function waitForUnitsTree(page: Page, matches: (params: URLSearchParams) => boolean) {
  return waitForApiResponse(page, 'GET', TREE_API, (url) => matches(url.searchParams));
}

function waitForUnitApplications(
  page: Page,
  code: string,
  matches: (params: URLSearchParams) => boolean = () => true,
) {
  return waitForApiResponse(page, 'GET', `${ADM_UNIT_API}/${code}/applications`, (url) =>
    matches(url.searchParams),
  );
}

function unitsTable(page: Page): Locator {
  return page.locator('app-administrative-units-table');
}

// The list is a tab of the maintenances, whose frame has the page title: its region names it.
function unitsTab(page: Page): Locator {
  return page.getByRole('region', { name: 'Unitats orgàniques' });
}

function unitRow(page: Page, code: string): Locator {
  return unitsTable(page).locator('tbody tr').filter({ hasText: code });
}

function chips(page: Page): Locator {
  return page.getByRole('group', { name: 'Filtres aplicats' }).getByRole('listitem');
}

function breadcrumbOf(page: Page): Locator {
  return page.getByRole('navigation', { name: 'Ruta de navegació' });
}

function treeToggle(page: Page, name: string): Locator {
  return page.getByRole('button', { name: `Unitats dependents de ${name}`, exact: true });
}

// The value of a term of a description list, such as "Codi" in "Dades bàsiques".
function definition(section: Locator, term: string): Locator {
  return section
    .locator('dt')
    .filter({ hasText: new RegExp(`^${term}$`) })
    .locator('xpath=following-sibling::dd[1]');
}

// The date as the page writes it, from the back-end's LocalDateTime (no time zone).
function shortDateTime(value: string): string {
  const [, year, month, day, hours, minutes] =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value) ?? [];
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

async function openList(page: Page): Promise<{ tree: UnitTree; lastSync: SyncRun | null }> {
  const treeResponse = waitForUnitsTree(
    page,
    (params) =>
      params.get('state') === 'V' &&
      params.get('minLevel') === '1' &&
      !params.has('page') &&
      !params.has('search'),
  );
  const lastSyncResponse = waitForApiResponse(page, 'GET', LAST_SYNC_API);
  await page.goto(LIST_ROUTE);
  await waitForInitialLoader(page);
  const tree = await expectJsonResponse<UnitTree>(await treeResponse);
  const lastSync = await lastSyncBody(await lastSyncResponse);
  await expect(unitsTab(page)).toBeVisible();
  return { tree, lastSync };
}

async function lastSyncBody(response: Response): Promise<SyncRun | null> {
  expect(response.ok(), `GET ${LAST_SYNC_API} returned ${response.status()}`).toBeTruthy();
  return response.status() === 204 ? null : ((await response.json()) as SyncRun);
}

async function searchUnits(
  page: Page,
  search: string,
  matches: (params: URLSearchParams) => boolean = () => true,
): Promise<UnitTree> {
  await showFilters(page.locator('app-section-container'), FILTERS_BUTTON);
  await page.locator(SEARCH_INPUT).fill(search);
  const response = waitForUnitsTree(
    page,
    (params) => params.get('search') === search && matches(params),
  );
  await page.getByRole('button', { name: SEARCH_BUTTON }).click();
  return expectJsonResponse<UnitTree>(await response);
}

test.describe('organizational units list', () => {
  test('opens on the valid units with the synchronization summary and the state applied', async ({
    page,
  }) => {
    const { tree, lastSync } = await openList(page);

    await expect(
      page.getByRole('button', { name: `${FILTERS_BUTTON} (1 filtre aplicat)` }),
    ).toBeVisible();
    await expect(chips(page)).toHaveText(['Estat: Vigent']);
    await expect(page.getByRole('button', { name: 'Treu el filtre Estat: Vigent' })).toBeVisible();

    // The state, level and superior unit columns are left for the column selector.
    await expect(unitsTable(page).locator('thead th .invai-table-header-label')).toHaveText([
      'Codi',
      'Denominació',
    ]);
    expect(tree.admUnit.map((unit) => unit.code)).toEqual([ROOT.code]);
    await expect(unitRow(page, ROOT.code).first()).toBeVisible();

    const summary = page.getByRole('region', { name: 'Sincronització amb DIR3CAIB' });
    await expect(summary.getByRole('button', { name: 'Sincronitzar ara' })).toBeEnabled();
    if (lastSync) {
      await expect(summary).toContainText(
        `Última sincronització: ${shortDateTime(lastSync.startedAt)}`,
      );
      const result = { OK: 'Correcta', KO: 'Fallida', RUNNING: 'En curs' }[lastSync.result];
      await expect(summary).toContainText(result);
    } else {
      await expect(summary).toContainText("Encara no s'ha fet cap sincronització.");
    }
  });

  test('searches by name or code and lists every state once the state chip is taken out', async ({
    page,
  }) => {
    await openList(page);

    const valid = await searchUnits(page, STATE_SEARCH, (params) => params.get('state') === 'V');
    expect(treeCodes(valid)).toContain(VALID_ABAQUA);
    expect(treeCodes(valid)).not.toContain(EXTINCT_ABAQUA);
    await expect(unitRow(page, VALID_ABAQUA)).toBeVisible();
    await expect(unitRow(page, EXTINCT_ABAQUA)).toHaveCount(0);
    await expect(chips(page)).toHaveText([`Nom o codi: ${STATE_SEARCH}`, 'Estat: Vigent']);
    await expect(
      page.getByRole('button', { name: `${FILTERS_BUTTON} (2 filtres aplicats)` }),
    ).toBeVisible();

    // Without the state every unit is listed, and the state column shows which is which.
    const everyState = waitForUnitsTree(
      page,
      (params) => params.get('search') === STATE_SEARCH && !params.has('state'),
    );
    await page.getByRole('button', { name: 'Treu el filtre Estat: Vigent' }).click();
    await expectJsonResponse<UnitTree>(await everyState);
    await expect(chips(page)).toHaveText([`Nom o codi: ${STATE_SEARCH}`]);
    await expect(
      unitsTable(page).getByRole('columnheader', { name: 'Estat', exact: true }),
    ).toBeVisible();
    await expect(unitRow(page, VALID_ABAQUA)).toContainText('Vigent');
    await expect(unitRow(page, EXTINCT_ABAQUA)).toContainText('Extingida');

    // Neteja goes back to the valid units of every name: the tree the list opened with, which the
    // service keeps, so it shows without asking the server again.
    await showFilters(page.locator('app-section-container'), FILTERS_BUTTON);
    await page.getByRole('button', { name: RESET_BUTTON }).click();
    await expect(chips(page)).toHaveText(['Estat: Vigent']);
    await expect(page.locator(SEARCH_INPUT)).toHaveValue('');
    await expect(unitRow(page, ROOT.code).first()).toBeVisible();
    await expect(unitRow(page, EXTINCT_ABAQUA)).toHaveCount(0);
    await expect(
      unitsTable(page).getByRole('columnheader', { name: 'Estat', exact: true }),
    ).toHaveCount(0);
  });

  test('hangs the units found from the units above them, all open, and folds them', async ({
    page,
  }) => {
    await openList(page);

    // The tree brings the matches with the units above them, up to the Govern.
    const found = await searchUnits(page, TREE_SEARCH);
    expect(treeCodes(found).sort()).toEqual(
      [ROOT.code, DEPARTMENT.code, SECRETARIAT.code, UNIT.code].sort(),
    );

    const department = unitRow(page, DEPARTMENT.code);
    const toggle = treeToggle(page, DEPARTMENT.name);
    await expect(unitRow(page, ROOT.code)).toHaveAttribute('data-depth', '0');
    await expect(department).toHaveAttribute('data-depth', '1');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(unitRow(page, UNIT.code)).toHaveAttribute('data-depth', '2');
    await expect(unitRow(page, SECRETARIAT.code)).toHaveAttribute('data-depth', '2');

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(unitRow(page, UNIT.code)).toHaveCount(0);
    await expect(unitRow(page, SECRETARIAT.code)).toHaveCount(0);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(unitRow(page, UNIT.code)).toBeVisible();
  });

  test('shows the whole tree from the Govern, with no paginator', async ({ page }) => {
    const { tree } = await openList(page);
    expect(treeCodes(tree)).toEqual(expect.arrayContaining([DEPARTMENT.code, UNIT.code]));
    await expect(unitsTable(page).locator('.p-paginator')).toHaveCount(0);

    // The root starts unfolded, so the departments are in sight and their units are not.
    await expect(unitRow(page, ROOT.code)).toHaveAttribute('data-depth', '0');
    await expect(treeToggle(page, ROOT.name)).toHaveAttribute('aria-expanded', 'true');
    await expect(unitRow(page, DEPARTMENT.code)).toHaveAttribute('data-depth', '1');
    await expect(treeToggle(page, DEPARTMENT.name)).toHaveAttribute('aria-expanded', 'false');
    await expect(unitRow(page, UNIT.code)).toHaveCount(0);

    await treeToggle(page, DEPARTMENT.name).click();
    await expect(unitRow(page, UNIT.code)).toHaveAttribute('data-depth', '2');
  });

  test('unfolds and folds every unit from the toolbar', async ({ page }) => {
    await openList(page);
    const frame = page.locator('app-section-container');
    const expandAll = frame.getByRole('button', { name: 'Desplega totes les unitats orgàniques' });
    const collapseAll = frame.getByRole('button', { name: 'Plega totes les unitats orgàniques' });

    await expandAll.click();
    await expect(unitRow(page, UNIT.code)).toHaveAttribute('data-depth', '2');
    await expect(treeToggle(page, DEPARTMENT.name)).toHaveAttribute('aria-expanded', 'true');

    // Folding everything leaves only the Govern.
    await collapseAll.click();
    await expect(unitRow(page, ROOT.code)).toBeVisible();
    await expect(unitRow(page, DEPARTMENT.code)).toHaveCount(0);
    await expect(expandAll).toBeVisible();
  });

  test('adds the level and the superior unit from the column selector', async ({ page }) => {
    await openList(page);
    await searchUnits(page, UNIT.code);

    await page
      .locator('p-multiselect')
      .filter({ has: page.locator('#administrative-units-columns') })
      .click();
    const columnsPanel = page.locator('.p-multiselect-overlay');
    for (const column of ['Nivell', 'Unitat superior']) {
      await columnsPanel.getByRole('option', { name: column, exact: true }).click();
    }
    await page.keyboard.press('Escape');
    await expect(columnsPanel).toBeHidden();

    await expect(unitsTable(page).locator('thead th .invai-table-header-label')).toHaveText([
      'Codi',
      'Denominació',
      'Nivell',
      'Unitat superior',
    ]);
    const cells = unitRow(page, UNIT.code).locator('td');
    await expect(cells.nth(2)).toHaveText(String(UNIT.level));
    await expect(cells.nth(3)).toHaveText(DEPARTMENT.code);
  });

  test('opens a unit from the actions of its row and with the keyboard', async ({ page }) => {
    await openList(page);
    await searchUnits(page, UNIT.code);

    await selectRowAction(
      page,
      unitRow(page, UNIT.code),
      'Consulta',
      `Obrir les accions de ${UNIT.name}`,
    );
    await expect(page).toHaveURL(new RegExp(`${LIST_ROUTE}/${UNIT.code}$`));
    await expect(page.getByRole('heading', { level: 1, name: UNIT.name })).toBeVisible();

    // Back in the tree, a row takes the focus and opens with Enter.
    await page.getByRole('button', { name: "Arbre d'unitats orgàniques" }).click();
    await expect(page).toHaveURL(new RegExp(`${LIST_ROUTE}$`));
    const department = unitRow(page, DEPARTMENT.code);
    await department.focus();
    await expect(department).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`${LIST_ROUTE}/${DEPARTMENT.code}$`));
    await expect(page.getByRole('heading', { level: 1, name: DEPARTMENT.name })).toBeVisible();
  });

  test('tells when the units cannot be loaded', async ({ page }) => {
    await openList(page);
    const failed = await failApiRequest(
      page,
      'GET',
      TREE_API,
      { status: 500, json: { error: 'Error intern', message: 'E2E' } },
      { matchesUrl: (url) => url.searchParams.get('search') === STATE_SEARCH },
    );

    await showFilters(page.locator('app-section-container'), FILTERS_BUTTON);
    await page.locator(SEARCH_INPUT).fill(STATE_SEARCH);
    await page.getByRole('button', { name: SEARCH_BUTTON }).click();

    await expect.poll(() => failed.hits.length).toBe(1);
    await expect(page.getByText("No s'han pogut carregar les unitats orgàniques.")).toBeVisible();
    await expect(unitsTable(page)).toContainText(EMPTY_RESULTS);
  });
});

test.describe('organizational unit detail', () => {
  test('consults a unit with its hierarchy and goes back to the tree', async ({ page }) => {
    await openList(page);
    await searchUnits(page, UNIT.code);

    const detailResponse = waitForApiResponse(page, 'GET', `${ADM_UNIT_API}/${UNIT.code}`);
    await unitRow(page, UNIT.code).click();
    await expectJsonResponse(await detailResponse);
    await expect(page).toHaveURL(new RegExp(`${LIST_ROUTE}/${UNIT.code}$`));
    await expect(page.getByRole('heading', { level: 1, name: UNIT.name })).toBeVisible();

    const basicData = page.getByRole('region', { name: 'Dades bàsiques' });
    await expect(definition(basicData, 'Codi')).toContainText(`${UNIT.code} v${UNIT.version}`);
    await expect(definition(basicData, 'Denominació')).toHaveText(UNIT.name);
    await expect(definition(basicData, 'Estat')).toHaveText('Vigent');

    const hierarchy = page.getByRole('region', { name: 'Jerarquia' });
    await expect(definition(hierarchy, 'Nivell jeràrquic')).toHaveText(String(UNIT.level));
    // The department of a unit of the third level is also its superior unit.
    for (const term of ['Unitat orgànica arrel', 'Unitat orgànica superior']) {
      await expect(definition(hierarchy, term)).toContainText(DEPARTMENT.code);
      await expect(definition(hierarchy, term)).toContainText(DEPARTMENT.name);
    }

    await expect(breadcrumbOf(page).locator('[aria-current="page"]')).toHaveText(
      `${UNIT.code} v${UNIT.version}`,
    );
    await expect(page.getByRole('region', { name: 'Aplicacions associades' })).toBeVisible();

    await hierarchy.getByRole('button', { name: "Arbre d'unitats orgàniques" }).click();
    await expect(page).toHaveURL(new RegExp(`${LIST_ROUTE}$`));
    await expect(unitsTab(page)).toBeVisible();
  });

  test('lists the active applications of the unit and opens them', async ({
    page,
    disposableApplication,
  }) => {
    test.setTimeout(150_000);
    await setApplicationUnit(page, disposableApplication, QUIET_UNIT.code);

    const applicationsResponse = waitForApiResponse(
      page,
      'GET',
      `${ADM_UNIT_API}/${QUIET_UNIT.code}/applications`,
    );
    await page.goto(`${LIST_ROUTE}/${QUIET_UNIT.code}`);
    await waitForInitialLoader(page);
    const applications = await expectJsonResponse<{ content: Array<{ id: number }> }>(
      await applicationsResponse,
    );
    expect(applications.content.map((application) => application.id)).toContain(
      disposableApplication.id,
    );

    await expect(page.getByRole('heading', { level: 1, name: QUIET_UNIT.name })).toBeVisible();
    const section = page.getByRole('region', { name: 'Aplicacions associades' });
    const row = section.locator('tbody tr').filter({ hasText: disposableApplication.code });
    await expect(row).toBeVisible();
    await expect(row).toContainText(disposableApplication.name);

    await row.click();
    await expect(page).toHaveURL(new RegExp(`/aplicacions/${disposableApplication.id}/general$`));
  });

  test('consults the Govern, with no unit above it, and an extinct unit', async ({ page }) => {
    await page.goto(`${LIST_ROUTE}/${ROOT.code}`);
    await waitForInitialLoader(page);
    await expect(page.getByRole('heading', { level: 1, name: ROOT.name })).toBeVisible();
    let hierarchy = page.getByRole('region', { name: 'Jerarquia' });
    await expect(definition(hierarchy, 'Nivell jeràrquic')).toHaveText('1');
    // The Govern is its own root unit.
    await expect(definition(hierarchy, 'Unitat orgànica arrel')).toContainText(ROOT.code);
    await expect(definition(hierarchy, 'Unitat orgànica arrel')).toContainText(ROOT.name);
    await expect(definition(hierarchy, 'Unitat orgànica superior')).toHaveText('Cap');

    await page.goto(`${LIST_ROUTE}/${EXTINCT_ABAQUA_UNIT.code}`);
    await waitForInitialLoader(page);
    await expect(
      page.getByRole('heading', { level: 1, name: EXTINCT_ABAQUA_UNIT.name }),
    ).toBeVisible();
    const basicData = page.getByRole('region', { name: 'Dades bàsiques' });
    await expect(definition(basicData, 'Estat')).toHaveText('Extingida');
    hierarchy = page.getByRole('region', { name: 'Jerarquia' });
    await expect(definition(hierarchy, 'Nivell jeràrquic')).toHaveText(
      String(EXTINCT_ABAQUA_UNIT.level),
    );
    for (const term of ['Unitat orgànica arrel', 'Unitat orgànica superior']) {
      await expect(definition(hierarchy, term)).toContainText(EXTINCT_ABAQUA_UNIT.department.code);
      await expect(definition(hierarchy, term)).toContainText(EXTINCT_ABAQUA_UNIT.department.name);
    }
  });

  // The unit is the one of the page, so the filters of its applications leave it out.
  test('filters the applications of the unit', async ({
    page,
    disposableApplication: application,
  }, testInfo) => {
    test.setTimeout(150_000);
    await setApplicationUnit(page, application, QUIET_UNIT.code);
    await page.goto(`${LIST_ROUTE}/${QUIET_UNIT.code}`);
    await waitForInitialLoader(page);

    const section = page.getByRole('region', { name: 'Aplicacions associades' });
    const row = section.locator('tbody tr').filter({ hasText: application.code });
    await expect(row).toBeVisible();
    await showFilters(section, FILTERS_BUTTON);
    await expect(section.locator('#applications-filter-administrative-unit')).toHaveCount(0);

    const unknown = `E2E-NONE-${uniqueToken(testInfo)}`;
    await section.locator('#applications-filter-application').fill(unknown);
    const none = waitForUnitApplications(
      page,
      QUIET_UNIT.code,
      (params) => params.get('applicationName') === unknown && params.get('statusId') === '1',
    );
    await section.getByRole('button', { name: SEARCH_BUTTON }).click();
    expect((await expectJsonResponse<ApplicationsPage>(await none)).totalElements).toBe(0);
    await expect(section.locator('tbody')).toContainText(EMPTY_RESULTS);
    await expect(chips(page)).toHaveText([`Aplicació: ${unknown}`, 'Estat: Actiu']);
    await expect(
      section.getByRole('button', { name: `${FILTERS_BUTTON} (2 filtres aplicats)` }),
    ).toBeVisible();

    await section.locator('#applications-filter-application').fill(application.name);
    const found = waitForUnitApplications(
      page,
      QUIET_UNIT.code,
      (params) => params.get('applicationName') === application.name,
    );
    await section.getByRole('button', { name: SEARCH_BUTTON }).click();
    expect(
      (await expectJsonResponse<ApplicationsPage>(await found)).content.map(({ id }) => id),
    ).toEqual([application.id]);
    await expect(row).toBeVisible();

    // Neteja goes back to the active applications of the unit.
    const reset = waitForUnitApplications(
      page,
      QUIET_UNIT.code,
      (params) => !params.has('applicationName') && params.get('statusId') === '1',
    );
    await section.getByRole('button', { name: RESET_BUTTON }).click();
    await expectJsonResponse(await reset);
    await expect(chips(page)).toHaveText(['Estat: Actiu']);
    await expect(section.locator('#applications-filter-application')).toHaveValue('');
    await expect(row).toBeVisible();
  });

  test('tells when the applications of the unit cannot be loaded', async ({ page }) => {
    const failed = await failApiRequest(
      page,
      'GET',
      `${ADM_UNIT_API}/${QUIET_UNIT.code}/applications`,
      { status: 500, json: { error: 'Error intern', message: 'E2E' } },
    );
    await page.goto(`${LIST_ROUTE}/${QUIET_UNIT.code}`);
    await waitForInitialLoader(page);

    await expect.poll(() => failed.hits.length).toBe(1);
    await expect(page.getByText("No s'han pogut carregar les aplicacions.")).toBeVisible();
    // The unit itself is still shown.
    await expect(page.getByRole('heading', { level: 1, name: QUIET_UNIT.name })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Dades bàsiques' })).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Aplicacions associades' }).locator('tbody'),
    ).toContainText(EMPTY_RESULTS);
  });

  test('tells when the unit does not exist', async ({ page }) => {
    const unknown = 'A00000000';
    const response = waitForApiResponse(page, 'GET', `${ADM_UNIT_API}/${unknown}`);
    await page.goto(`${LIST_ROUTE}/${unknown}`);
    await waitForInitialLoader(page);
    expect((await response).status()).toBe(400);

    // The back-end answers a structured 400, which the server error dialog shows with its reason.
    const dialog = page.getByRole('dialog', { name: 'Error de validació' });
    await expect(dialog.getByRole('alert')).toHaveText(
      'El codi de la unitat administrativa indicat no existeix a DIR3CAIB.',
    );
    await dialogFooterButton(dialog, "Tanca el missatge d'error").click();
    await expect(dialog).toBeHidden();

    await expect(page.getByRole('heading', { level: 1, name: 'Unitat orgànica' })).toBeVisible();
    await expect(
      page.getByRole('alert').filter({ hasText: "No s'ha pogut carregar la unitat orgànica." }),
    ).toBeVisible();
    await page.getByRole('button', { name: "Arbre d'unitats orgàniques" }).click();
    await expect(page).toHaveURL(new RegExp(`${LIST_ROUTE}$`));
  });
});

test.describe('synchronization with DIR3CAIB', () => {
  // Runs a real synchronization: the back-end reads DIR3CAIB (VPN) and applies its changes to the
  // local copy of the units, as the scheduled run does.
  test('synchronizes from the list and shows the run on its page', async ({ page }) => {
    test.setTimeout(180_000);
    await openList(page);

    // Holds the real request until the running state has been checked.
    let release: () => void = () => undefined;
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route(
      (url) => url.pathname === SYNC_API,
      async (route) => {
        if (route.request().method() !== 'POST') return route.fallback();
        await released;
        return route.fallback();
      },
    );

    const summary = page.getByRole('region', { name: 'Sincronització amb DIR3CAIB' });
    // A run takes about ten seconds, more when DIR3CAIB is slow: longer than waitForApiResponse.
    const syncResponse = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' && new URL(response.url()).pathname === SYNC_API,
      { timeout: 120_000 },
    );
    syncResponse.catch(() => undefined);
    await summary.getByRole('button', { name: 'Sincronitzar ara' }).click();
    await expect(summary.getByRole('button', { name: 'Sincronitzant…' })).toBeDisabled();
    await expect(summary.getByRole('status')).toHaveText(
      'Sincronitzant les unitats orgàniques amb DIR3CAIB. Pot tardar uns segons.',
    );
    release();

    const response = await syncResponse;
    const run = await expectJsonResponse<SyncRun>(response);
    expect(run.result, `The synchronization failed: ${run.failureReason}`).toBe('OK');
    const added = run.addedCount ?? 0;
    const modified = run.modifiedCount ?? 0;
    const removed = run.removedCount ?? 0;

    await expect(page.getByText('Sincronització completada')).toBeVisible();
    await expect(
      page.getByText(
        `Unitats afegides: ${added}. Modificades: ${modified}. Eliminades: ${removed}.`,
      ),
    ).toBeVisible();

    await expect(page).toHaveURL(new RegExp(`${SYNC_ROUTE}$`));
    await expect(
      page.getByRole('heading', { level: 1, name: 'Sincronització amb DIR3CAIB' }),
    ).toBeVisible();
    const last = page.getByRole('region', { name: 'Última sincronització' });
    await expect(definition(last, 'Resultat')).toHaveText('Correcta');
    await expect(definition(last, 'Tipus')).toHaveText('Manual');
    await expect(definition(last, 'Llançada per')).toHaveText(run.executedBy ?? '');
    await expect(definition(last, 'Unitats afegides')).toHaveText(String(added));
    await expect(definition(last, 'Unitats modificades')).toHaveText(String(modified));
    await expect(definition(last, 'Unitats eliminades')).toHaveText(String(removed));

    const differences = page.getByRole('region', { name: "Canvis de l'última sincronització" });
    if (added + modified + removed === 0) {
      await expect(last).toContainText('La sincronització no ha trobat cap canvi.');
      await expect(differences).toHaveCount(0);
    } else {
      await expect(differences.locator('tbody tr').first()).toBeVisible();
    }
  });

  test('tells when a synchronization fails and shows the last run again', async ({ page }) => {
    const lastSyncResponse = waitForApiResponse(page, 'GET', LAST_SYNC_API);
    await page.goto(SYNC_ROUTE);
    await waitForInitialLoader(page);
    const lastSync = await lastSyncBody(await lastSyncResponse);

    await failApiRequest(page, 'POST', SYNC_API, {
      status: 500,
      json: { error: 'Error intern', message: 'E2E' },
    });
    const reloaded = waitForApiResponse(page, 'GET', LAST_SYNC_API);
    await page.getByRole('button', { name: 'Sincronitzar ara' }).click();

    await expect(
      page.getByText("No s'han pogut sincronitzar les unitats orgàniques."),
    ).toBeVisible();
    await expect(await lastSyncBody(await reloaded)).toEqual(lastSync);
    await expect(page.getByRole('button', { name: 'Sincronitzar ara' })).toBeEnabled();
    if (lastSync) {
      const last = page.getByRole('region', { name: 'Última sincronització' });
      await expect(definition(last, 'Inici')).toContainText(shortDateTime(lastSync.startedAt));
    }
  });

  test('shows a refused synchronization in the server error dialog', async ({ page }) => {
    await page.goto(SYNC_ROUTE);
    await waitForInitialLoader(page);

    await failApiRequest(page, 'POST', SYNC_API, {
      status: 400,
      json: { error: 'Error de validació', message: 'Ja hi ha una sincronització en curs.' },
    });
    await page.getByRole('button', { name: 'Sincronitzar ara' }).click();

    const dialog = page.getByRole('dialog', { name: 'Error de validació' });
    await expect(dialog.getByRole('alert')).toHaveText('Ja hi ha una sincronització en curs.');
    // The dialog says it all: no error toast on top of it.
    await expect(page.getByText("No s'han pogut sincronitzar les unitats orgàniques.")).toHaveCount(
      0,
    );
  });

  test('hangs from the list in the breadcrumb', async ({ page }) => {
    await page.goto(SYNC_ROUTE);
    await waitForInitialLoader(page);

    const breadcrumb = breadcrumbOf(page);
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText('Sincronització');
    await breadcrumb.getByRole('link', { name: 'Ut. Orgànica' }).click();
    await expect(page).toHaveURL(new RegExp(`${LIST_ROUTE}$`));
  });
});

test('the sidebar opens the organizational units, the first section of the maintenances', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await waitForInitialLoader(page);

  const sidebar = page.getByRole('navigation', { name: 'Navegació lateral' });
  await sidebar.getByRole('button', { name: 'Manteniments' }).click();
  const sections = sidebar.locator('.sidebar-submenu a');
  await expect(sections.first()).toHaveText('Ut. Orgànica');
  await sections.first().click();
  await expect(page).toHaveURL(new RegExp(`${LIST_ROUTE}$`));
  await expect(
    page.locator('.maintenances-tabs').getByRole('link', { name: 'Ut. Orgànica' }),
  ).toHaveAttribute('aria-current', 'page');
  await expect(unitsTab(page)).toBeVisible();
});

test('takes the previous URLs of the units to the maintenances', async ({ page }) => {
  await page.goto('/unitats-organiques');
  await expect(page).toHaveURL(new RegExp(`${LIST_ROUTE}$`));
  await expect(unitsTab(page)).toBeVisible();

  await page.goto(`/unitats-organiques/${UNIT.code}`);
  await expect(page).toHaveURL(new RegExp(`${LIST_ROUTE}/${UNIT.code}$`));
  await expect(page.getByRole('heading', { level: 1, name: UNIT.name })).toBeVisible();
});
