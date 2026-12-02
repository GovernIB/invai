import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

const DEFAULT_ROW_ACTIONS_BUTTON = 'Obrir les accions del registre';

export async function selectOption(
  page: Page,
  inputId: string,
  optionName?: string,
): Promise<void> {
  await page.locator(`#${inputId}`).click();

  const option = optionName
    ? page.getByRole('option', { name: optionName, exact: true })
    : page.getByRole('option').first();

  await expect(option, `No options are available for #${inputId}`).toBeVisible();
  await option.click();
}

export async function selectFilteredOption(
  page: Page,
  inputId: string,
  filterValue: string,
  optionName: string,
): Promise<void> {
  await page.locator(`#${inputId}`).click();

  const overlay = page.locator('.p-select-overlay:visible');
  const filter = overlay.locator('input.p-select-filter');
  await expect(filter, `The filter for #${inputId} is not available`).toBeVisible();
  await filter.fill(filterValue);

  const option = overlay.getByRole('option', { name: optionName, exact: true });
  await expect(option, `${optionName} is not available for #${inputId}`).toBeVisible();
  await option.click();
}

export async function selectRowAction(
  page: Page,
  row: Locator,
  action: string,
  rowActionsButton = DEFAULT_ROW_ACTIONS_BUTTON,
): Promise<void> {
  await row.getByRole('button', { name: rowActionsButton }).click();
  await page.getByRole('menuitem', { name: action, exact: true }).click();
}

// The close button in the header of a dialog shares its name with the footer action that does the
// same ("Continua editant", "Tanca el missatge d'error"): this is the footer one.
export function dialogFooterButton(dialog: Locator, name: string): Locator {
  return dialog.locator('.p-dialog-footer').getByRole('button', { name, exact: true });
}

// Picks the first option of an empty select and retries until the select shows a value: a list
// that re-renders while it opens (another test changed its catalog) can swallow the click.
export async function selectFirstOption(page: Page, inputId: string): Promise<void> {
  const select = page.locator(`#${inputId}`);
  const empty = (await select.textContent())?.trim() ?? '';
  await expect(async () => {
    if ((await select.getAttribute('aria-expanded')) !== 'true') await select.click();
    const option = page.getByRole('option').first();
    await expect(option, `No options are available for #${inputId}`).toBeVisible({
      timeout: 5_000,
    });
    await option.click();
    await expect(select).not.toHaveText(empty, { timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
}
