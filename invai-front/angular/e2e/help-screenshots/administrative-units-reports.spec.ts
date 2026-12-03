import type { Locator, Page } from '@playwright/test';

import { expect, test } from '../support/auth.fixture';
import { CleanupRegistry } from '../support/cleanup-registry';
import { uniqueToken } from '../support/data';
import {
  expectScreenHelp,
  helpDialog,
  maskText,
  openApp,
  saveHelpImage,
  topicPath,
  uiText,
  type HelpLocale,
} from './capture';
import { createExampleApplication, findCatalogs } from './example-applications';

// Example applications for the captures; real ones never appear in the help.
const EXAMPLE_NAMES = [
  "Registre d'entrada (exemple)",
  'Portal de tràmits (exemple)',
  'Gestió de subvencions (exemple)',
];
// A unit of DIR3CAIB with no applications of its own (see administrative-units.spec.ts), so its
// detail lists only the examples.
const QUIET_UNIT = 'A04013549';
const ROOT_UNIT = 'Govern de les Illes Balears';
const EXAMPLE_USER = { ca: 'Usuari de proves', es: 'Usuario de pruebas' };
// Rows of the tree in the list capture: the root and the first departments under it.
const TREE_ROWS = 8;

test.use({ actionTimeout: 15_000 });

const routes = (locale: HelpLocale) => {
  const units = `/${uiText(locale, 'manteniments')}/${uiText(locale, 'unitats-organiques')}`;
  return {
    units,
    unit: `${units}/${QUIET_UNIT}`,
    sync: `${units}/${uiText(locale, 'sincronitzacio')}`,
    report: `/${uiText(locale, 'informes')}`,
  };
};

async function openScreen(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page.locator('.app-initial-loader')).toBeHidden({ timeout: 30_000 });
}

/** The clip of an area must fit in the viewport, and the app scrolls inside it: make room. */
async function withTallViewport(page: Page, capture: () => Promise<void>): Promise<void> {
  const viewport = page.viewportSize()!;
  try {
    await page.setViewportSize({ width: viewport.width, height: 1400 });
    await capture();
  } finally {
    await page.setViewportSize(viewport);
  }
}

/** Waits until the elements stop moving (a panel opening, the page scrolling) before a clip. */
async function waitUntilSettled(elements: Locator[]): Promise<void> {
  let previous = '';
  await expect
    .poll(
      async () => {
        const current = JSON.stringify(
          await Promise.all(elements.map((element) => element.boundingBox())),
        );
        const settled = current === previous;
        previous = current;
        return settled;
      },
      { intervals: [250] },
    )
    .toBe(true);
}

test('captures the organizational units, a unit, their synchronization and the report', async ({
  page,
}, testInfo) => {
  test.setTimeout(240_000);
  const cleanup = new CleanupRegistry(testInfo);
  try {
    const locale = await openApp(page);
    const route = routes(locale);
    const token = uniqueToken(testInfo, 5);
    const catalogs = { ...(await findCatalogs(page)), admUnitCode: QUIET_UNIT };
    for (const [index, name] of EXAMPLE_NAMES.entries()) {
      await createExampleApplication(page, cleanup, { name, code: `AU${token}${index}`, catalogs });
    }
    const section = page.locator('app-section-container').first();
    const header = section.locator('.section-container__header');

    // The list, the first maintenance tab: the synchronization box and the top of the tree, which
    // opens on the root.
    await openScreen(page, route.units);
    const unitRows = page.locator('app-administrative-units-table tbody tr');
    // Other units carry its name too («Presidència del Govern…»): the root is the only top row.
    await expect(unitRows.and(page.locator('[data-depth="0"]')).first()).toContainText(ROOT_UNIT);
    await expect(unitRows.nth(TREE_ROWS - 1)).toBeVisible();
    await withTallViewport(page, () =>
      saveHelpImage(page, section, locale, 'administrative-units/imgs/list.webp', {
        area: [header, unitRows.nth(TREE_ROWS - 1)],
        margin: 0,
      }),
    );

    // A unit: its data, its hierarchy and its applications, which are only the examples.
    await openScreen(page, route.unit);
    const applications = page.locator('app-administrative-unit-applications');
    for (const name of EXAMPLE_NAMES) {
      await expect(applications.getByRole('cell', { name, exact: true })).toBeVisible();
    }
    await expect(applications.locator('tbody tr')).toHaveCount(EXAMPLE_NAMES.length);
    await saveHelpImage(page, section, locale, 'administrative-units/imgs/detail.webp');

    // The last synchronization, without the person who launched it.
    await openScreen(page, route.sync);
    await expect(section.getByRole('heading', { level: 2 }).first()).toBeVisible();
    const launcher = section
      .locator('dt')
      .filter({ hasText: uiText(locale, 'Llançada per') })
      .locator('xpath=following-sibling::dd[1]');
    if (await launcher.count()) await maskText(launcher, EXAMPLE_USER[locale]);
    await saveHelpImage(page, section, locale, 'administrative-units/imgs/sync.webp');

    // The report, narrowed to the examples with the quick search.
    await openScreen(page, route.report);
    const reportRows = page.locator('app-reports-table tbody tr');
    await section
      .getByRole('textbox', { name: uiText(locale, "Cerca ràpida d'aplicacions a l'informe") })
      .fill(`AU${token}`);
    for (const name of EXAMPLE_NAMES) {
      await expect(reportRows.getByRole('cell', { name, exact: true })).toBeVisible();
    }
    await expect(reportRows).toHaveCount(EXAMPLE_NAMES.length);
    await saveHelpImage(page, section, locale, 'reports/imgs/applications.webp');

    // The filters of the tabs, with one of them open.
    const filters = page.locator('app-search-filters');
    // Its name starts with the glyph of its icon, so it is not matched exactly.
    await filters.getByRole('button', { name: uiText(locale, 'Més filtres') }).click();
    const tabFilters = page.locator('app-report-filters-form[more-filters]');
    await tabFilters
      .getByRole('button', { name: uiText(locale, 'Desenvolupament'), exact: true })
      .click();
    await expect(page.locator('#reports-filter-providerSearch')).toBeVisible();
    const moreFiltersHeading = filters.getByRole('heading', {
      name: uiText(locale, 'Més filtres'),
    });
    await withTallViewport(page, async () => {
      // Opening a panel scrolls the page, which would leave the heading above the clip.
      await moreFiltersHeading.evaluate((heading) =>
        heading.scrollIntoView({ block: 'start', behavior: 'instant' }),
      );
      await waitUntilSettled([moreFiltersHeading, tabFilters]);
      await saveHelpImage(page, filters, locale, 'reports/imgs/more-filters.webp', {
        area: [moreFiltersHeading, tabFilters],
      });
    });
  } finally {
    await cleanup.runAll();
  }
});

test('validates the help of the organizational units and the report', async ({ page }) => {
  test.setTimeout(240_000);
  const locale = await openApp(page);
  const route = routes(locale);
  const screens = [
    [route.units, 'administrative-units/list.md'],
    [route.unit, 'administrative-units/detail.md'],
    [route.sync, 'administrative-units/sync.md'],
    [route.report, 'reports/applications.md'],
  ] as const;

  for (const [path, document] of screens) {
    await openScreen(page, path);
    // The header button opens the topic of the screen, as Ctrl + K does.
    const helpButton = page
      .locator('app-section-container .section-container__header')
      .first()
      .getByRole('button', { name: uiText(locale, 'Obrir ajuda'), exact: true });
    await helpButton.click();
    const title = topicPath(locale, document).at(-1)!;
    await expect(
      helpDialog(page).getByRole('heading', { level: 3, name: title, exact: true }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(helpDialog(page)).toBeHidden();
    await expectScreenHelp(page, locale, document);
  }
});
