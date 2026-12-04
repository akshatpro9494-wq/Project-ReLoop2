import { expect, test } from '@playwright/test';

test('production exposes public browsing with no fixture records, utilities or source documents', async ({ page, request }) => {
  const issues: string[] = [];
  page.on('pageerror', (error) => issues.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Give everything a second life.' })).toBeVisible();
  await expect(page.getByText('No listings are available yet.')).toBeVisible();
  await expect(page.locator('#demo-portal-role')).toHaveCount(0);
  for (const service of ['recycle', 'e-waste', 'donate', 'repair', 'exchange', 'sell-scrap']) {
    await page.goto('/' + service);
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('main')).not.toContainText(/demo|synthetic|fictional/i);
  }
  await page.goto('/marketplace');
  await expect(page.getByRole('heading', { name: 'No listings available in your area yet' })).toBeVisible();
  await page.goto('/partners');
  await expect(page.getByRole('button', { name: 'Apply as a Partner Facility' })).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/demonstration|demo partner/i);
  expect((await request.get('/assets/aistudio/RELOOP_BLUEPRINT_f93d2079.md')).status()).toBe(404);
  expect((await request.get('/photos/demo-lamp.webp')).status()).toBe(404);
  const manifest = await request.get('/manifest.webmanifest');
  expect(manifest.ok()).toBe(true);
  expect((await manifest.json()).short_name).toBe('ReLoop');
  expect(issues).toEqual([]);
});

test('production account actions and privileged routes are closed to anonymous visitors', async ({ page, request }) => {
  for (const path of ['/listings/create', '/pickup', '/checkout', '/orders', '/saved', '/notifications', '/settings/payouts']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: /sign in to continue|account services are currently unavailable/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /publish|confirm booking/i })).toHaveCount(0);
  }
  for (const path of ['/admin', '/collector', '/partner']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: /restricted/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /switch to/i })).toHaveCount(0);
  }
  const response = await request.get('/api/health');
  const health = (await response.json()).readiness;
  expect(response.headers()['cache-control']).toBe('no-store');
  expect(health.mode).toBe('public');
  expect(health.firebaseConfigured).toBe(true);
  expect(health.authConfigured).toBe(true);
  expect(health.databaseConfigured).toBe(true);
  expect(health.liveListingsEnabled).toBe(false);
  expect(health.liveCollectionsEnabled).toBe(false);
  expect(health.externalUpiConfigured).toBe(false);
  expect((await request.get('/api/not-a-route')).status()).toBe(404);
  expect((await request.post('/api/ai/classify', { data: { consentGranted: true, description: 'Paper' } })).status()).toBe(503);
});

test('production renders English and Hindi home without horizontal overflow', async ({ page }, testInfo) => {
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Give everything a second life.' })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`public-${width}.png`), fullPage: true });
    await page.getByRole('button', { name: 'हिन्दी में बदलें' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.getByRole('button', { name: 'Switch to English' }).click();
  }
});

test('production service worker serves the public shell offline', async ({ page, context }) => {
  await page.goto('/');
  await expect.poll(
    () => page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.state),
    { timeout: 20_000 },
  ).toBe('activated');
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Give everything a second life.' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText(/offline/i);
  await expect(page.locator('#demo-portal-role')).toHaveCount(0);
});
