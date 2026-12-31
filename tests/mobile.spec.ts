import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' });

test.beforeEach(async ({ page }) => {
  await page.route(/^https:/, route => route.abort());
});

test('long filter values stay readable and the whole field opens the native picker', async ({ page }) => {
  const dealer = 'Downtown Dubai Pre-Owned Vehicles and Commercial Sales';
  await page.route('**/api/listings', route => route.fulfill({ json: {
    refresh: { intervalHours: 12 },
    listings: [{ kind: 'car', title: 'City hatchback', checkedAt: Date.now(), source: dealer,
      url: 'https://dealer.example/cars/1', priceAED: 38000, vatIncluded: true }],
  } }));
  await page.goto('/#cars');
  await expect(page.locator('.market .feed a')).toBeVisible();
  await page.getByLabel('All dealers').selectOption(dealer);
  await page.getByLabel('Max price').selectOption('40000');
  const filters = page.locator('.market .filter-select');
  await expect(filters.first().locator('.select-value')).toHaveText(dealer);
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 720 });
    await page.evaluate(() => document.fonts.ready);
    for (const label of await filters.all()) {
      const field = label.locator('select');
      await expect(field).toHaveCSS('font-size', '16px');
      expect(await label.evaluate(el => {
        const select = el.querySelector('select')!;
        const text = el.querySelector('.select-value')!;
        return select.clientHeight >= 44 && select.clientWidth >= el.clientWidth - 1
          && select.clientHeight >= el.clientHeight - 1 && text.clientHeight >= text.scrollHeight
          && text.clientWidth >= text.scrollWidth && el.scrollWidth <= el.clientWidth + 1;
      })).toBe(true);
    }
  }
  await page.locator('.reset').tap();
  await expect(filters.first().locator('.select-value')).toHaveText('All dealers');
});

test('mobile rental and car examples keep the price and action below full width details', async ({ page }) => {
  await page.goto('/#district/jlt');
  const topics = page.locator('dialog select');
  for (const topic of ['apartments', 'cars']) {
    await topics.selectOption(topic);
    const rows = page.locator('dialog .priced');
    await expect(rows.first()).toBeVisible();
    for (const width of [320, 375, 430]) {
      await page.setViewportSize({ width, height: 740 });
      await page.evaluate(() => document.fonts.ready);
      const broken = await rows.evaluateAll(elements => elements.filter(row => {
        const details = row.firstElementChild!.getBoundingClientRect();
        const price = row.querySelector('b')!.getBoundingClientRect();
        const browse = row.querySelector('.browse')!.getBoundingClientRect();
        return details.width < row.clientWidth - 1 || details.bottom > Math.min(price.top, browse.top)
          || (price.right > browse.left && price.bottom > browse.top) || row.scrollWidth > row.clientWidth + 1;
      }).map(row => row.textContent));
      expect(broken).toEqual([]);
    }
  }
  await page.setViewportSize({ width: 320, height: 700 });
  await topics.selectOption('companies');
  await expect(page.locator('.topics .select-value')).toHaveText('Jobs & employers');
  expect(await page.locator('.topics label').evaluate(label =>
    label.querySelector('.select-value')!.getBoundingClientRect().right <=
    label.querySelector('.topic-index')!.getBoundingClientRect().left)).toBe(true);
  await page.locator('.dismiss').tap();
  await expect(page.locator('dialog')).toHaveCount(0);
});

test('the result count and rent sort label fit beside reset at 320px in every language', async ({ page }) => {
  await page.goto('/');
  await page.locator('.budget select').selectOption('300000');
  const heading = page.locator('.directory .result-heading');
  for (const lang of ['en', 'de', 'fr', 'es', 'ru']) {
    await page.locator('.language select').selectOption(lang);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await page.evaluate(() => document.fonts.ready);
    const wrapped = await heading.locator('[role="status"], .sort').evaluateAll(labels =>
      labels.filter(label => {
        const text = document.createRange();
        text.selectNodeContents(label);
        return text.getBoundingClientRect().height > parseFloat(getComputedStyle(label).lineHeight) * 1.5;
      }).map(label => label.textContent));
    expect(wrapped, lang).toEqual([]);
    const targetSize = await heading.locator('.reset').evaluate((button: HTMLButtonElement) =>
      Math.min(button.offsetWidth, button.offsetHeight));
    expect(targetSize, lang).toBeGreaterThanOrEqual(44);
  }
});

test('missing rent estimates sort last, do not pass a budget and allow a manual quote', async ({ page }) => {
  await page.goto('/');
  await page.locator('.rooms select').selectOption('bed3');
  const district = page.locator('#district-card-discovery-gardens');
  await expect(district.locator('.rent')).toHaveText('No estimate');
  await page.locator('.sort').tap();
  await expect(page.locator('.district-list a').last()).toHaveId('district-card-discovery-gardens');
  await district.tap();
  const input = page.locator('.planner input').first();
  await expect(input).toHaveValue('');
  await expect(input).toHaveAttribute('aria-invalid', 'false');
  await input.fill('120000');
  await expect(page.locator('.planner output')).toContainText('10,000 AED');
  await page.locator('dialog select').selectOption('apartments');
  await expect(page.locator('.rents dd').nth(3)).toHaveText('No estimate');
  await page.locator('.dismiss').tap();
  await page.locator('.budget select').selectOption('175000');
  await expect(district).toHaveCount(0);
  await expect(page.locator('#district-card-jvc')).toBeVisible();
});
