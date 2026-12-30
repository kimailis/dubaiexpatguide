import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/^https:/, route => route.abort());
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('browse, search and filter direct rentals, jobs and used cars on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  const base = { checkedAt: Date.now(), source: 'Agency', district: 'marina', priceAED: 82000, kind: 'apartment' };
  await page.route('**/api/listings', route => route.fulfill({ json: {
    refresh: { intervalHours: 12, succeeded: 3, total: 3 },
    listings: [
      { ...base, title: 'One bedroom', url: 'https://agency.example/1' },
      { ...base, title: 'Apartment', priceAED: 63000, district: 'deira', url: 'https://agency.example/2' },
      { kind: 'car', source: 'Dealer', title: 'White hatchback', priceAED: 45000, checkedAt: Date.now(), url: 'https://dealer.example/3' },
      { kind: 'job', title: 'Desk agent', source: 'Hotels', checkedAt: Date.now(), url: 'https://hotel.example/4' },
      { ...base, title: 'Stale', checkedAt: Date.now() - 49 * 3600000, url: 'https://agency.example/stale' },
      { ...base, title: 'Unsafe', url: 'http://agency.example/bad' }, null,
    ],
  } }));
  await page.goto('/');
  const links = page.locator('.market .feed a');
  const nav = page.getByRole('navigation');
  await nav.getByText('Rentals').click();
  await expect(links).toHaveCount(2);
  await expect(links.first()).toHaveAttribute('href', 'https://agency.example/2');
  await page.getByLabel('All districts').selectOption('marina');
  await expect(links).toHaveCount(1);
  await expect(links).toHaveAttribute('href', 'https://agency.example/1');
  await page.getByLabel('Yearly limit').selectOption('70000');
  await expect(links).toHaveCount(0);
  await page.locator('.reset').click();
  await page.getByRole('searchbox').fill('deira');
  await expect(links).toHaveCount(1);
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.getByRole('searchbox')).toBeFocused();
  await expect(links).toHaveCount(2);
  await nav.getByText('Jobs').click();
  await page.getByLabel('All employers').selectOption('Hotels');
  await expect(links).toHaveAttribute('href', 'https://hotel.example/4');
  await expect(links).toHaveAttribute('rel', 'noopener noreferrer');
  await nav.getByText('Cars').click();
  await page.getByLabel('All dealers').selectOption('Dealer');
  await page.getByLabel('Max price').selectOption('40000');
  await expect(links).toHaveCount(0);
  await page.getByLabel('Max price').selectOption('50000');
  await expect(links).toHaveAttribute('href', 'https://dealer.example/3');
  await expect(page.locator('.schedule')).toContainText('12');
  await page.goBack();
  await expect(nav.locator('[aria-current]')).toHaveText('Jobs');
  await nav.getByText('Districts').click();
  await expect(page.locator('.district-list a')).toHaveCount(14);
});

test('checklist persists, guide paging and close return to the right view', async ({ page }) => {
  await page.goto('/');
  await page.locator('.primary a[href="#guides"]').press('Enter');
  const checklist = page.locator('.checklist');
  await checklist.locator('summary').press('Enter');
  await expect(checklist.getByRole('link')).toHaveCount(6);
  await checklist.getByRole('checkbox').first().press('Space');
  await expect(checklist.locator('summary')).toContainText('1 / 6');
  await page.reload();
  await checklist.locator('summary').press('Enter');
  await expect(checklist.getByRole('checkbox').first()).toBeChecked();
  await page.locator('a[href="#guide/employment"]').press('Enter');
  const first = await page.locator('dialog select').inputValue();
  await page.locator('.forward').press('Enter');
  await expect(page.locator('dialog select')).not.toHaveValue(first);
  await expect(page.locator('dialog .reading')).toBeFocused();
  await page.locator('.page-turn button').first().click();
  await expect(page.locator('dialog select')).toHaveValue(first);
  await page.locator('#close-guide-btn').click();
  await expect(page).toHaveURL(/#guides$/);
  await expect(page.locator('.primary [aria-current]')).toHaveText('Guides');
  await expect(checklist.getByRole('checkbox').first()).toBeChecked();
});

test('district size, rent calculator and overview shortcuts work', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Home size').selectOption('studio');
  const estimate = Number((await page.locator('#district-card-marina .rent').innerText()).replace(/\D/g, ''));
  await page.locator('#district-card-marina').click();
  const fields = page.locator('.money-fields input');
  await expect(fields.first()).toHaveValue(String(estimate));
  await fields.first().fill('120000');
  await fields.last().fill('6500');
  await page.getByRole('radio', { name: '2', exact: true }).check();
  const totals = page.locator('.planner output');
  await expect(totals).toContainText('66,500 AED');
  await expect(totals).toContainText('10,000 AED');
  await fields.first().fill('-10');
  await expect(totals).toContainText('whole dirhams');
  await page.setViewportSize({ width: 390, height: 820 });
  await page.locator('.quick-links').getByText('Rentals').click();
  await expect(page.locator('dialog select')).toHaveValue('apartments');
  await page.locator('.dismiss').click();
  await page.locator('.reset').click();
  await expect(page.getByLabel('Home size')).toHaveValue('bed1');
});

test('offline street layer falls back to the local map, recenter restores pins', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.coast')).toBeVisible();
  const first = page.locator('.district-pin').first();
  // Leaflet may translate the whole pane, or recompute individual transforms.
  // Compare the actual location within the map, allowing for pixel rounding.
  const position = () => first.evaluate(element => {
    const map = element.closest('.leaflet-container')!.getBoundingClientRect();
    const pin = element.getBoundingClientRect();
    return { x: pin.x - map.x, y: pin.y - map.y };
  });
  await expect(page.locator('[data-district="deira"] .pin-caption')).toBeVisible();
  const start = await position();
  const displacement = async () => {
    const pin = await position();
    return Math.hypot(pin.x - start.x, pin.y - start.y);
  };
  await page.locator('[data-district="deira"] .pin-caption').click();
  await expect(page.locator('dialog h1')).toHaveText('Deira');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Street map' }).click();
  await expect(page.locator('.map-key')).toContainText('unavailable');
  await expect(page.locator('.coast')).toBeVisible();
  await page.locator('.leaflet-control-zoom-in').click();
  await expect.poll(displacement).toBeGreaterThan(10);
  await page.getByRole('button', { name: 'Fit all results' }).click();
  await expect.poll(displacement).toBeLessThan(2);
  await expect(page.locator('.district-pin')).toHaveCount(14);
});

test('read-only city endpoint is safe, retries are local and empty states are honest', async ({ page, request }) => {
  const response = await request.get('/api/listings');
  expect(response.headers()['cache-control']).toBe('no-store');
  expect((await response.json()).listings).toEqual([]);
  expect((await request.post('/api/listings')).status()).toBe(405);
  await page.route('**/api/listings', route => route.abort(), { times: 1 });
  await page.goto('/#cars');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('.notice')).toContainText('No current listings');
  await expect(page.locator('.feed')).toHaveCount(0);
});
