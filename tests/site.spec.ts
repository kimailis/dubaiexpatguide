import { expect, test } from '@playwright/test';

test('production routes isolate the server and return meaningful status codes', async ({ request }) => {
  for (const path of ['/server.cjs', '/server.cjs.map', '/assets/missing.js', '/api/missing', '/api/districts/no/data']) {
    expect((await request.get(path)).status()).toBe(404);
  }
  const response = await request.get('/api/districts/difc/data?refresh=true&districtName=other');
  expect(response.headers()['x-data-source']).toBe('static');
  expect(response.headers()['content-security-policy']).toContain("script-src 'self'");
  expect((await response.json()).listings).toEqual([]);
  expect((await (await request.get('/api/health')).json()).districts).toBe(14);
});

test.beforeEach(async ({ page }) => {
  // CI must work without external map or image requests.
  await page.route(/^https:/, route => route.abort());
});

test('search, rent ceiling, map and keyboard navigation stay in sync', async ({ page }) => {
  await page.goto('/');
  const markers = page.locator('.leaflet-marker-icon');
  await expect(markers).toHaveCount(14);
  await page.locator('.budget select').selectOption('55000');
  await expect(markers).toHaveCount(3);
  await page.locator('.pets').click();
  await expect(markers).toHaveCount(2);
  await page.locator('.reset').click();
  await page.getByRole('searchbox').fill('  DIFC ');
  await expect(markers).toHaveCount(1);
  const link = page.locator('#district-card-difc');
  await link.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(link).toBeFocused();
  await page.getByRole('searchbox').fill('nonexistent');
  await expect(page.locator('#no-districts')).toBeVisible();
  await expect(markers).toHaveCount(0);
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test('responsive layout and themes at ' + width, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height: 820 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('.theme-toggle').click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    for (const lang of ['es','de','ru','fr','en']) {
      await page.locator('.language select').selectOption(lang);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('.district-list a')).toHaveCount(14);
      expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
    }
    if (width <= 940) {
      await expect(page.locator('.leaflet-container')).toHaveCount(0);
      await page.locator('.switch-view').click();
      await expect(page.locator('.leaflet-marker-icon')).toHaveCount(14);
      await page.locator('.switch-view').click();
    }
    await page.route('**/api/districts/**', route => route.abort());
    await page.locator('#district-card-marina').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    for (const tab of ['companies','apartments','cars','pets','demographics','tax']) {
      if (width < 768) await dialog.locator('select').selectOption(tab);
      else await dialog.locator('#tab-btn-' + tab).click();
      await expect(dialog.locator('.advisory')).toBeVisible();
      if (tab === 'cars') await expect(dialog.locator('a[href*="dubizzle.com"]').first()).toBeVisible();
    }
    await page.keyboard.press('Escape');
    await page.locator('a[href="#guide/employment"]').click();
    await expect(dialog.getByRole('heading', { name: 'Employment & Visas' })).toBeVisible();
    await page.goBack();
    await expect(dialog).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('only sourced offers show a provider and check date', async ({ page }) => {
  await page.route('**/api/districts/**', route => route.fulfill({ json: { listings: [null, { kind: 'job', title: 'Incomplete' }, {
    kind: 'job', title: 'Demo role', source: 'Example board', checkedAt: Date.now(),
    url: 'https://example.org/role',
  }] } }));
  await page.goto('/#district/difc');
  await page.locator('#tab-btn-companies').click();
  await expect(page.locator('.feed a')).toHaveAttribute('href', 'https://example.org/role');
  await expect(page.locator('.feed')).toContainText('Example board');
  await expect(page.locator('.advisory')).toContainText('illustrative');
  await page.locator('#tab-btn-apartments').click();
  await expect(page.locator('.feed')).toHaveCount(0);
});

test('production responses restrict content, permissions and request methods', async ({ request }) => {
  for (const path of ['/', '/api/health', '/api/districts/difc/data', '/api/missing']) {
    const headers = (await request.get(path)).headers();
    const directives = headers['content-security-policy'].split(';');
    expect(directives).toEqual(expect.arrayContaining([
      "base-uri 'none'", "object-src 'none'", "frame-ancestors 'self'", "form-action 'none'",
      "script-src 'self'", "script-src-attr 'none'", "style-src 'self'", "connect-src 'self'",
    ]));
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['permissions-policy']).toContain('geolocation=()');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['strict-transport-security']).toContain('max-age=31536000');
    expect(headers['x-powered-by']).toBeUndefined();
  }
  expect((await request.head('/')).status()).toBe(200);
  const response = await request.post('/api/health');
  expect(response.status()).toBe(405);
  expect(response.headers().allow).toBe('GET, HEAD');
});

test('skip link, map keyboard controls, dialog scrolling and focus restoration', async ({ page }) => {
  const blocked: string[] = [];
  await page.exposeFunction('reportBlocked', (directive: string) => blocked.push(directive));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', e => (window as any).reportBlocked(e.effectiveDirective));
  });
  await page.goto('/');
  await page.locator('.skip-link').press('Enter');
  await expect(page.locator('main')).toBeFocused();
  const marker = page.locator('.district-pin').filter({ has: page.locator('[data-district="marina"]') });
  await expect(marker).toHaveAccessibleName(/Marina/);
  await marker.focus();
  await expect(page.locator('.map-summary')).toContainText('Marina');
  await page.keyboard.press('Escape');
  await expect(page.locator('.map-summary')).toHaveCount(0);
  await marker.press('Space');
  const panel = page.locator('dialog [role=region]');
  await expect(panel).toBeVisible();
  await page.locator('#tab-btn-companies').press('Enter');
  await expect.poll(() => panel.evaluate(e => e.scrollHeight - e.clientHeight)).toBeGreaterThan(0);
  await panel.press('PageDown');
  await expect.poll(() => panel.evaluate(e => e.scrollTop)).toBeGreaterThan(0);
  const employer = page.locator('dialog [aria-expanded]').first();
  await expect(employer).toHaveAttribute('aria-expanded', 'true');
  await employer.press('Enter');
  await expect(employer).toHaveAttribute('aria-expanded', 'false');
  await employer.press('Enter');
  await expect(employer).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(marker).toBeFocused();
  expect(blocked).toEqual([]);
});
