import { test, expect } from '@playwright/test';

/** The app must boot and render its shell with no console errors. */
test('dashboard loads with the brand and a create action', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('/');
  await expect(page.getByText('Career Studio').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start a résumé' }).first()).toBeVisible();

  // The PWA/service-worker and a missing favicon can log benign noise; fail only
  // on real app errors.
  const real = errors.filter((e) => !/favicon|service worker|workbox|manifest/i.test(e));
  expect(real, real.join('\n')).toHaveLength(0);
});

test('key routes are reachable', async ({ page }) => {
  await page.goto('/#/tracker');
  await expect(page.getByText(/application/i).first()).toBeVisible();
});
