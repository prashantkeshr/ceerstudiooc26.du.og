import { test, expect, type Page } from '@playwright/test';

/** Create a fresh résumé from the template picker and land in the editor. */
async function createResume(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a résumé' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Choose a template' });
  await expect(dialog).toBeVisible();
  await dialog.locator('.dash-tile').first().click();
  await expect(page).toHaveURL(/#\/resume\//);
  await expect(page.locator('.preview-wrap .paper').first()).toBeVisible();
}

/** Switch to a studio pane by its tab — a no-op on wide layouts where every
 *  pane is shown side by side and the tabs are hidden. */
async function ensurePane(page: Page, name: 'Content' | 'Preview' | 'Design') {
  const tab = page.getByRole('button', { name, exact: true });
  if (await tab.isVisible().catch(() => false)) await tab.click();
}

test('create a résumé and see the live preview', async ({ page }) => {
  await createResume(page);
  await expect(page.locator('.preview-wrap .paper .r-name').first()).toBeVisible();
});

test('switching template changes the rendered class', async ({ page }) => {
  await createResume(page);
  await ensurePane(page, 'Design');
  const paper = page.locator('.preview-wrap .paper').first();
  const before = await paper.getAttribute('class');
  await page.locator('.tpl-pick .tpl-opt:not(.active)').first().click();
  await expect(async () => {
    expect(await paper.getAttribute('class')).not.toBe(before);
  }).toPass({ timeout: 5000 });
});

test('Rearrange mode makes the preview draggable', async ({ page }) => {
  await createResume(page);
  await page.getByRole('button', { name: 'Rearrange' }).click();
  await expect(page.locator('.preview-wrap .paper.rearranging')).toBeVisible();
  // Wrappers are present even for empty sections (the tag is absolute-positioned,
  // so assert DOM presence rather than visibility).
  await expect(page.locator('.preview-wrap .r-drag-wrap').first()).toBeAttached();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('.preview-wrap .paper.rearranging')).toHaveCount(0);
});

test('photo framing controls appear when the photo is enabled', async ({ page }) => {
  await createResume(page);
  const advanced = page.getByRole('button', { name: 'Advanced' });
  if (await advanced.isVisible().catch(() => false)) await advanced.click();
  await ensurePane(page, 'Design');
  await page.getByRole('checkbox', { name: 'Show profile photo' }).check();
  await expect(page.getByText(/Showing area/i)).toBeVisible();
  await expect(page.getByText(/^Size:/)).toBeVisible();
});
