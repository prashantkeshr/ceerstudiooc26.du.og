import { test, expect } from '@playwright/test';

test('salary tools estimate a monthly in-hand from CTC', async ({ page }) => {
  await page.goto('/#/tracker');

  // Open the collapsible Salary & CTC tools panel.
  await page.getByText(/Salary & CTC tools/i).click();
  const panel = page.locator('details', { hasText: 'Salary & CTC tools' });
  await expect(panel.getByText(/Estimated monthly in-hand/i)).toBeVisible();

  // The CTC label and input are siblings (not associated), so target by field.
  const ctc = panel.locator('.field', { hasText: 'Annual CTC' }).locator('input');
  await ctc.fill('1500000');

  // A rupee-formatted monthly figure is shown.
  await expect(panel.locator('text=/₹[0-9,]+/').first()).toBeVisible();
});
