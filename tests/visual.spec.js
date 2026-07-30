import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 420, height: 812 } });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('idle page matches snapshot', async ({ page }) => {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);
  await expect(page).toHaveScreenshot('idle.png');
});

test('settings panel open matches snapshot', async ({ page }) => {
  await page.locator('#settings-btn').click();
  await page.waitForTimeout(300);
  await expect(page).toHaveScreenshot('settings-open.png');
});

test('settings panel open in Czech matches snapshot', async ({ page }) => {
  await page.locator('#settings-btn').click();
  await page.locator('#language-select').selectOption('cs');
  await page.waitForTimeout(300);
  await expect(page).toHaveScreenshot('settings-czech.png');
});

test('idle page in Czech matches snapshot', async ({ page }) => {
  await page.locator('#settings-btn').click();
  await page.locator('#language-select').selectOption('cs');
  await page.locator('#settings-close').click();
  await page.waitForTimeout(300);
  await expect(page).toHaveScreenshot('idle-czech.png');
});
