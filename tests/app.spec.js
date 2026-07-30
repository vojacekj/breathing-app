import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('page loads with correct title', async ({ page }) => {
  await expect(page).toHaveTitle('Breathing');
  await expect(page.locator('header h1')).toHaveText('Breathing');
});

test('action button shows Start initially', async ({ page }) => {
  await expect(page.locator('#action-btn')).toHaveText('Start');
});

test('settings panel opens on gear click and closes on close button', async ({ page }) => {
  const panel = page.locator('#settings-panel');
  await expect(panel).toHaveAttribute('aria-hidden', 'true');

  await page.locator('#settings-btn').click();
  await expect(panel).toHaveAttribute('aria-hidden', 'false');

  await page.locator('#settings-close').click();
  await expect(panel).toHaveAttribute('aria-hidden', 'true');
});

test('settings panel closes on Escape', async ({ page }) => {
  const panel = page.locator('#settings-panel');
  await page.locator('#settings-btn').click();
  await expect(panel).toHaveAttribute('aria-hidden', 'false');

  await page.keyboard.press('Escape');
  await expect(panel).toHaveAttribute('aria-hidden', 'true');
});

test('protocol select has three options', async ({ page }) => {
  const options = page.locator('#protocol-select-main option');
  await expect(options).toHaveCount(3);
  await expect(options.nth(0)).toHaveText('Power Breath Hold');
  await expect(options.nth(1)).toHaveText('Box Breathing');
  await expect(options.nth(2)).toHaveText('4-7-8 Breathing');
});

test('changing protocol updates description', async ({ page }) => {
  await page.locator('#protocol-select-main').selectOption('box');
  const desc = page.locator('#protocol-desc-main');
  await expect(desc).not.toBeEmpty();
});

test('switching to Czech updates UI language', async ({ page }) => {
  await page.locator('.locale-btn[data-locale="cs"]').click();
  await expect(page.locator('header h1')).toHaveText('Dýchání');

  await expect(page.locator('#timer-display')).toHaveText('Připraven');
  await expect(page.locator('#action-btn')).toHaveText('Start');
});

test('switching back to English restores language', async ({ page }) => {
  await page.locator('.locale-btn[data-locale="cs"]').click();
  await page.locator('.locale-btn[data-locale="en"]').click();
  await expect(page.locator('header h1')).toHaveText('Breathing');
});

test('Start button changes to End when session begins', async ({ page }) => {
  const btn = page.locator('#action-btn');
  await btn.click();
  await expect(btn).toHaveText('End');
});

test('rounds control adjusts value', async ({ page }) => {
  const input = page.locator('#rounds-input');
  await expect(input).toHaveValue('3');
  await page.locator('#rounds-incr').click();
  await expect(input).toHaveValue('4');
  await page.locator('#rounds-decr').click();
  await expect(input).toHaveValue('3');
});

test('rounds control hidden during exercise', async ({ page }) => {
  await expect(page.locator('#rounds-control')).toBeVisible();
  await page.locator('#action-btn').click();
  await expect(page.locator('#rounds-control')).not.toBeVisible();
  await page.locator('#action-btn').click();
  await expect(page.locator('#rounds-control')).toBeVisible();
});

test('protocol selector hidden during exercise', async ({ page }) => {
  await expect(page.locator('#idle-protocol')).toBeVisible();
  await page.locator('#action-btn').click();
  await expect(page.locator('#idle-protocol')).not.toBeVisible();
  await page.locator('#action-btn').click();
  await expect(page.locator('#idle-protocol')).toBeVisible();
});

test('circle is rendered', async ({ page }) => {
  const circle = page.locator('#circle');
  await expect(circle).toBeVisible();
});

test('offline page renders', async ({ page }) => {
  await page.goto('/offline.html');
  await expect(page.locator('h1')).toHaveText("You're offline");
});

test('circle glow element exists', async ({ page }) => {
  await expect(page.locator('#circle-glow')).toBeVisible();
});
