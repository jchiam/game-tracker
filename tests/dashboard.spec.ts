import { test, expect } from '@playwright/test';

test.describe('Grind Dashboard', () => {
  test('signed out, /dashboard shows the sign-in prompt under its heading', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await expect(
      page.locator('main').getByRole('button', { name: /sign in with google/i }),
    ).toBeVisible();
  });

  test('fits a phone-width viewport without horizontal scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
