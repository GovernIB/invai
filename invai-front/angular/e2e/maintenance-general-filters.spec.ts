import type { Page } from '@playwright/test';

import { expect, test } from './support/auth.fixture';
import { CleanupRegistry } from './support/cleanup-registry';
import { uniqueToken } from './support/data';
import {
  apiUrl,
  expectApiJsonResponse,
  expectJsonResponse,
  expectSuccessfulResponse,
  waitForApiResponse,
} from './support/http';
import {
  expectToast,
  findRow,
  hasQuery,
  INACTIVE_ROW_ACTIONS_BUTTON,
  openMaintenancePanel,
  SEARCH_BUTTON,
  showFilters,
  waitForInitialLoader,
} from './support/maintenance-resources';
import {
  ACTIVE_STATUS_ID,
  type EnvironmentRecord,
  INACTIVE_STATUS_ID,
  registerSoftDeleteCleanup,
  SYSTEMS_API,
} from './support/systems';
import { selectOption, selectRowAction } from './support/ui';

const FILTERS_BUTTON = 'Mostra o amaga els filtres';
const GENERAL_ROUTE = '/manteniments/general';
const STATUS_FILTER_LISTS: Array<{
  panelId: string;
  title: string;
  prefix: string;
  apiPath: string;
  quickSearchLabel: string;
  viewDialogTitle: string;
  restoreButton: string;
  restoredToast: string;
  // Each path is covered by at least one list: the read-only view or the row menu.
  restoreFrom: 'view' | 'row';
  // Required fields besides the names.
  extraPayload?: (token: string) => Record<string, string>;
}> = [
  {
    panelId: 'categories',
    title: 'Categories',
    prefix: 'categories',
    apiPath: '/invaiback/api/category',
    quickSearchLabel: 'Cerca ràpida de categories',
    viewDialogTitle: 'Consultar categoria',
    restoreButton: 'Restaura la categoria',
    restoredToast: "La categoria s'ha restaurat correctament.",
    restoreFrom: 'view',
  },
  {
    panelId: 'system-types',
    title: "Sistemes d'informació",
    prefix: 'system-types',
    apiPath: '/invaiback/api/system-type',
    quickSearchLabel: "Cerca ràpida de sistemes d'informació",
    viewDialogTitle: "Consultar sistema d'informació",
    restoreButton: "Restaura el sistema d'informació",
    restoredToast: "El sistema d'informació s'ha restaurat correctament.",
    restoreFrom: 'view',
  },
  {
    panelId: 'fields',
    title: 'Àmbits',
    prefix: 'fields',
    apiPath: '/invaiback/api/field',
    quickSearchLabel: "Cerca ràpida d'àmbits",
    viewDialogTitle: 'Consultar àmbit',
    restoreButton: "Restaura l'àmbit",
    restoredToast: "L'àmbit s'ha restaurat correctament.",
    restoreFrom: 'row',
  },
  {
    panelId: 'commissions',
    title: 'Comissió informàtica',
    prefix: 'commissions',
    apiPath: '/invaiback/api/commission',
    quickSearchLabel: 'Cerca ràpida de comissions',
    viewDialogTitle: 'Consultar comissió informàtica',
    restoreButton: 'Restaura la comissió informàtica',
    restoredToast: "La comissió informàtica s'ha restaurat correctament.",
    restoreFrom: 'row',
    extraPayload: (token) => ({
      expedientNumber: `E2E-R${token}`,
      approvalDate: '2026-07-21',
      commissionType: 'TECNICA',
    }),
  },
];

interface CatalogRecord {
  id: number;
  name: string;
  nameEs: string;
  deletedAt: string | null;
}

test.describe('general catalogs restore', () => {
  for (const list of STATUS_FILTER_LISTS) {
    test(`${list.panelId}: an inactive record is found with the inactive filter and restored from its ${list.restoreFrom}`, async ({
      page,
    }, testInfo) => {
      test.setTimeout(180_000);
      const cleanup = new CleanupRegistry(testInfo);
      const token = uniqueToken(testInfo);
      const payload = {
        name: `E2E Restaurable ${token}`,
        nameEs: `E2E Restaurable ES ${token}`,
        ...list.extraPayload?.(token),
      };

      try {
        await page.goto(`${GENERAL_ROUTE}#${list.panelId}`);
        await waitForInitialLoader(page);
        const record = await expectApiJsonResponse<CatalogRecord>(
          await page.request.post(apiUrl(page, list.apiPath), { data: payload }),
          `POST ${list.apiPath}`,
        );
        registerSoftDeleteCleanup<CatalogRecord>({
          page,
          cleanup,
          label: `${list.panelId} ${payload.name}`,
          pathname: list.apiPath,
          target: { id: record.id, matches: (item) => item.name === payload.name },
        });
        const deleteResponse = await page.request.delete(
          apiUrl(page, `${list.apiPath}/${record.id}`),
        );
        expect(deleteResponse.ok(), await deleteResponse.text()).toBeTruthy();

        const panel = await openMaintenancePanel(page, list.title);
        await showFilters(panel, FILTERS_BUTTON);
        await page.locator(`#${list.prefix}-filter-name`).fill(payload.name);
        await selectOption(page, `${list.prefix}-filter-status`, 'Inactiu');
        const inactivePromise = waitForApiResponse(page, 'GET', list.apiPath, (url) =>
          hasQuery(url, { name: payload.name, statusId: INACTIVE_STATUS_ID }),
        );
        await panel.getByRole('button', { name: SEARCH_BUTTON }).click();
        const inactive = await expectJsonResponse<{ content: CatalogRecord[] }>(
          await inactivePromise,
        );
        expect(inactive.content.map(({ id }) => id)).toEqual([record.id]);

        const restorePromise = waitForApiResponse(
          page,
          'PUT',
          `${list.apiPath}/reactivate/${record.id}`,
        );
        // After restoring, the list goes back to the default active filter.
        const activePromise = waitForApiResponse(
          page,
          'GET',
          list.apiPath,
          (url) => hasQuery(url, { statusId: ACTIVE_STATUS_ID }) && !url.searchParams.has('name'),
        );
        const row = findRow(panel, payload.name);
        if (list.restoreFrom === 'row') {
          await selectRowAction(page, row, 'Restaura', INACTIVE_ROW_ACTIONS_BUTTON);
        } else {
          await row.click();
          const dialog = page.getByRole('dialog');
          await expect(
            dialog.getByRole('heading', { name: list.viewDialogTitle, exact: true }),
          ).toBeVisible();
          await dialog.getByRole('button', { name: list.restoreButton, exact: true }).click();
        }

        const response = await restorePromise;
        expect(response.request().postDataJSON()).toBeNull();
        expect(await expectJsonResponse<CatalogRecord>(response)).toMatchObject({
          id: record.id,
          deletedAt: null,
        });
        await expectToast(page, list.restoredToast);
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expectSuccessfulResponse(await activePromise);
        // The filters fold away after a change; the chip shows the status in force.
        await expect(
          panel.getByRole('button', { name: 'Treu el filtre Estat: Actiu', exact: true }),
        ).toBeVisible();
      } finally {
        await cleanup.runAll();
      }
    });
  }
});

test.describe('environments restore', () => {
  test('an inactive environment is found with the inactive filter and restored', async ({
    page,
  }, testInfo) => {
    test.setTimeout(180_000);
    const cleanup = new CleanupRegistry(testInfo);
    const token = uniqueToken(testInfo);
    const payload = {
      code: `E2E${token}`,
      name: `E2E Entorn restaurable ${token}`,
      nameEs: `E2E Entorno restaurable ${token}`,
    };

    try {
      await page.goto('/manteniments/sistemes#environments');
      await waitForInitialLoader(page);
      const environment = await expectApiJsonResponse<EnvironmentRecord>(
        await page.request.post(apiUrl(page, SYSTEMS_API.environments), { data: payload }),
        `POST ${SYSTEMS_API.environments}`,
      );
      registerSoftDeleteCleanup<EnvironmentRecord>({
        page,
        cleanup,
        label: `environment ${payload.code}`,
        pathname: SYSTEMS_API.environments,
        target: { id: environment.id, matches: (item) => item.code === payload.code },
      });
      const deleteResponse = await page.request.delete(
        apiUrl(page, `${SYSTEMS_API.environments}/${environment.id}`),
      );
      expect(deleteResponse.ok(), await deleteResponse.text()).toBeTruthy();

      const panel = await openMaintenancePanel(page, 'Entorns');
      await showFilters(panel, FILTERS_BUTTON);
      await page.locator('#environments-filter-code').fill(payload.code);
      await selectOption(page, 'environments-filter-status', 'Inactiu');
      const inactivePromise = waitForApiResponse(page, 'GET', SYSTEMS_API.environments, (url) =>
        hasQuery(url, { code: payload.code, statusId: INACTIVE_STATUS_ID }),
      );
      await panel.getByRole('button', { name: SEARCH_BUTTON }).click();
      const inactive = await expectJsonResponse<{ content: EnvironmentRecord[] }>(
        await inactivePromise,
      );
      expect(inactive.content.map(({ id }) => id)).toEqual([environment.id]);

      const row = findRow(panel, payload.code);
      await row.click();
      const dialog = page.getByRole('dialog');
      await expect(
        dialog.getByRole('heading', { name: 'Consultar entorn', exact: true }),
      ).toBeVisible();
      await expect(dialog.getByRole('button', { name: "Edita l'entorn" })).toHaveCount(0);
      const restorePromise = waitForApiResponse(
        page,
        'PUT',
        `${SYSTEMS_API.environments}/reactivate/${environment.id}`,
      );
      await dialog.getByRole('button', { name: "Restaura l'entorn", exact: true }).click();
      const response = await restorePromise;
      expect(response.request().postDataJSON()).toBeNull();
      expect(await expectJsonResponse<EnvironmentRecord>(response)).toMatchObject({
        id: environment.id,
        deletedAt: null,
      });
      await expectToast(page, "L'entorn s'ha restaurat correctament.");
      await expect(dialog).toHaveCount(0);

      // After a mutation the list goes back to the default active filter.
      await showFilters(panel, FILTERS_BUTTON);
      await page.locator('#environments-filter-code').fill(payload.code);
      const activePromise = waitForApiResponse(page, 'GET', SYSTEMS_API.environments, (url) =>
        hasQuery(url, { code: payload.code, statusId: ACTIVE_STATUS_ID }),
      );
      await panel.getByRole('button', { name: SEARCH_BUTTON }).click();
      await expectSuccessfulResponse(await activePromise);
      await expect(findRow(panel, payload.code)).toBeVisible();
      await expect(
        findRow(panel, payload.code).getByRole('button', { name: INACTIVE_ROW_ACTIONS_BUTTON }),
      ).toHaveCount(0);
      await selectRowAction(page, findRow(panel, payload.code), 'Consulta');
      await expect(
        dialog.getByRole('button', { name: "Edita l'entorn", exact: true }),
      ).toBeVisible();
    } finally {
      await cleanup.runAll();
    }
  });
});

test.describe('general maintenance filters', () => {
  test('commission filters validate the date range and send dates, type and quick search', async ({
    page,
  }) => {
    const requests = recordApiRequests(page);
    const commissionRequests = () =>
      requests.filter((url) => url.pathname === '/invaiback/api/commission');
    await page.goto(`${GENERAL_ROUTE}#commissions`);
    await waitForInitialLoader(page);
    const panel = await openMaintenancePanel(page, 'Comissió informàtica');
    await showFilters(panel, FILTERS_BUTTON);

    await fillDate(page, 'commissions-filter-date-from', '10/05/2026');
    await fillDate(page, 'commissions-filter-date-to', '01/05/2026');
    const before = commissionRequests().length;
    await panel.getByRole('button', { name: SEARCH_BUTTON }).click();
    await expect(
      panel.getByRole('alert').filter({
        hasText: 'La data inicial no pot ser posterior a la data final.',
      }),
    ).toBeVisible();
    await expect(page.locator('#commissions-filter-date-from')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    await expect(page.locator('#commissions-filter-date-from')).toHaveAttribute(
      'aria-describedby',
      'commissions-filter-date-range-error',
    );
    expect(commissionRequests()).toHaveLength(before);

    await fillDate(page, 'commissions-filter-date-to', '31/05/2026');
    await expect(panel.getByRole('alert')).toHaveCount(0);
    await selectOption(page, 'commissions-filter-type', 'Tècnica');
    const filtered = {
      approvalDateFrom: '2026-05-10',
      approvalDateTo: '2026-05-31',
      commissionType: 'TECNICA',
      statusId: ACTIVE_STATUS_ID,
    };
    const filteredPromise = waitForApiResponse(page, 'GET', '/invaiback/api/commission', (url) =>
      hasQuery(url, filtered),
    );
    await panel.getByRole('button', { name: SEARCH_BUTTON }).click();
    const filteredUrl = new URL((await filteredPromise).url());
    expect(filteredUrl.searchParams.has('search')).toBe(false);
    await expect(
      panel.getByRole('button', { name: `${FILTERS_BUTTON} (4 filtres aplicats)`, exact: true }),
    ).toBeVisible();

    const quickSearchPromise = waitForApiResponse(page, 'GET', '/invaiback/api/commission', (url) =>
      hasQuery(url, { ...filtered, search: 'EXP-42' }),
    );
    await panel.getByRole('textbox', { name: 'Cerca ràpida de comissions' }).fill('  EXP-42 ');
    await quickSearchPromise;
  });

  for (const list of STATUS_FILTER_LISTS) {
    test(`${list.panelId}: the status and the quick search reach the back-end`, async ({
      page,
    }) => {
      await page.goto(`${GENERAL_ROUTE}#${list.panelId}`);
      await waitForInitialLoader(page);
      const panel = await openMaintenancePanel(page, list.title);
      await showFilters(panel, FILTERS_BUTTON);
      await expect(page.locator(`#${list.prefix}-filter-status`)).toHaveText('Actiu');

      await selectOption(page, `${list.prefix}-filter-status`, 'Inactiu');
      await expect(page.locator(`#${list.prefix}-filter-status`)).toHaveText('Inactiu');
      const inactivePromise = waitForApiResponse(page, 'GET', list.apiPath, (url) =>
        hasQuery(url, { statusId: INACTIVE_STATUS_ID }),
      );
      await panel.getByRole('button', { name: SEARCH_BUTTON }).click();
      const inactive = await expectJsonResponse<{ content: { deletedAt: string | null }[] }>(
        await inactivePromise,
      );
      expect(inactive.content.filter(({ deletedAt }) => deletedAt === null)).toEqual([]);

      const searchPromise = waitForApiResponse(page, 'GET', list.apiPath, (url) =>
        hasQuery(url, { statusId: INACTIVE_STATUS_ID, search: 'E2E' }),
      );
      await panel.getByRole('textbox', { name: list.quickSearchLabel }).fill('  E2E ');
      const searchUrl = new URL((await searchPromise).url());
      expect(searchUrl.searchParams.has('quickSearch')).toBe(false);

      // Taking the status chip out lists the active and the inactive ones.
      const allPromise = waitForApiResponse(
        page,
        'GET',
        list.apiPath,
        (url) => !url.searchParams.has('statusId') && hasQuery(url, { search: 'E2E' }),
      );
      await panel
        .getByRole('button', { name: 'Treu el filtre Estat: Inactiu', exact: true })
        .click();
      await expectSuccessfulResponse(await allPromise);
      await expect(panel.getByRole('button', { name: /^Treu el filtre Estat/ })).toHaveCount(0);
    });
  }
});

function recordApiRequests(page: Page): URL[] {
  const requests: URL[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith('/invaiback/api/')) requests.push(url);
  });
  return requests;
}

async function fillDate(page: Page, inputId: string, value: string): Promise<void> {
  const input = page.locator(`#${inputId}`);
  await input.clear();
  // The datepicker only parses typed input that comes with key events.
  await input.pressSequentially(value);
  await input.press('Escape');
  await expect(input).toHaveValue(value);
}
