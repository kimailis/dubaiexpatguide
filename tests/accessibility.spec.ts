import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const topics = ['overview', 'tax', 'companies', 'apartments', 'cars', 'pets', 'demographics'];

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route(/^https:/, route => route.fulfill({
    contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
  }));
});

for (const [width, colorScheme] of [[1280, 'light'], [320, 'dark']] as const) {
  test('WCAG 2.2 A and AA automated checks at ' + width, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width, height: 840 });
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    // Include the longer live-listing UI and disclosure button in both themes.
    await page.route('**/api/districts/**', route => route.fulfill({ json: { listings: [
      ...Array.from({ length: 12 }, (_, n) => ({ kind: 'car', title: 'Used sedan ' + n,
        url: 'https://dealer.example/cars/' + n, source: 'Dealer', priceAED: 30000 + n,
        checkedAt: Date.now(), vatIncluded: false })),
      { kind: 'apartment', title: 'One bedroom apartment in Dubai Marina', district: 'marina',
        source: 'Agency', priceAED: 105000, checkedAt: Date.now(), url: 'https://agency.example/flat' },
      { kind: 'job', title: 'Guest Services Supervisor', source: 'Employer', checkedAt: Date.now(),
        updatedAt: Date.now() - 86400000, url: 'https://employer.example/job' },
    ] } }));
    await page.goto('/');
    const scan = (name: string) => test.step(name, async () => {
      await page.evaluate(() => document.fonts.ready);
      // Wait until the dialog and the selected topic finish fading in.
      await expect.poll(() => page.evaluate(() =>
        [...document.querySelectorAll('dialog [style*="opacity"]')].every(el => getComputedStyle(el).opacity === '1')
      )).toBe(true);
      const { violations, incomplete } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect.soft(incomplete.filter(rule => rule.error).map(rule => rule.id), name).toEqual([]);
      expect.soft(violations.map(v => [v.id, v.nodes.map(n => [n.target, n.failureSummary])]), name).toEqual([]);
    });

    const marina = page.locator('#district-card-marina');
    await expect(marina).toBeVisible();
    if (width === 1280) await expect(page.locator('.district-pin')).toHaveCount(14);
    await scan('Directory');
    if (width === 320) {
      await page.locator('.switch-view').click();
      await expect(page.locator('.district-pin')).toHaveCount(14);
      await scan('Mobile map');
      await page.locator('.switch-view').click();
    }
    await marina.click();
    const region = page.locator('dialog [role=region]');
    await expect(region).toBeVisible();
    for (const topic of topics) {
      if (width === 320) await page.locator('dialog select').selectOption(topic);
      else await page.locator('#tab-btn-' + topic).click();
      if (topic === 'cars') await expect(page.locator('.more-listings')).toBeVisible();
      await scan(topic);
    }
    await page.keyboard.press('Escape');
    for (const guide of ['employment', 'property']) {
      await page.locator('a[href="#guide/' + guide + '"]').click();
      await expect(region).toBeVisible();
      await scan(guide + ' guide');
      await page.keyboard.press('Escape');
    }
    await page.locator('.checklist summary').click();
    await scan('Moving checklist');
    await page.locator('.checklist summary').click();
    await page.route('**/api/listings', route => route.fulfill({ json: {
      refresh: { intervalHours: 12, succeeded: 2, total: 3 },
      listings: [
        { kind: 'car', title: 'Sedan', url: 'https://dealer.example/1', priceAED: 34000, source: 'Dealer', checkedAt: Date.now() },
        { kind: 'apartment', title: 'Two bedroom home', district: 'marina', url: 'https://agent.example/2',
          priceAED: 98000, source: 'Agent', checkedAt: Date.now() },
        { kind: 'job', title: 'Teacher', source: 'School', url: 'https://school.example/3', checkedAt: Date.now() },
      ],
    } }));
    for (const view of ['rentals','cars','jobs']) {
      await page.locator('.primary a[href="#' + view + '"]').click();
      await expect(page.locator('.feed a')).toBeVisible();
      await scan(view);
    }
    const links = page.locator('footer button');
    await expect(links).toHaveCount(6);
    for (const button of await links.all()) {
      const name = await button.innerText();
      await button.click();
      await expect(region).toBeVisible();
      await scan(name);
      await page.keyboard.press('Escape');
    }
  });
}

test('reflow with custom text spacing in all languages at 320 CSS pixels', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await page.route('**/spacing.css', route => route.fulfill({ contentType: 'text/css', body:
    '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important } p { margin-bottom: 2em !important }',
  }));
  await page.addStyleTag({ url: '/spacing.css' });
  const check = async (name: string) => {
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() =>
      [...document.querySelectorAll('body, dialog, dialog [role=region], .filters, .masthead, .articles')]
        .filter(el => el.scrollWidth > el.clientWidth + 1).map(el => [el.tagName, el.className]));
    expect.soft(overflow, name).toEqual([]);
  };
  for (const lang of ['en', 'fr', 'es', 'de', 'ru']) {
    await page.locator('.language select').selectOption(lang);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await check(lang);
    await page.locator('#district-card-marina').click();
    for (const topic of topics) {
      await page.locator('dialog select').selectOption(topic);
      await check(lang + ' ' + topic);
    }
    await page.keyboard.press('Escape');
    for (const article of await page.locator('.articles a').all()) {
      await article.click();
      await expect(page.locator('dialog h1')).toBeVisible();
      await check(lang + ' ' + await article.innerText());
      await page.keyboard.press('Escape');
    }
  }
});

test('doubling text size at 320px preserves the directory in every language', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.route('**/text-size.css', route => route.fulfill({
    contentType: 'text/css', body: '* { font-size: var(--test-size) !important }',
  }));
  for (const lang of ['en', 'fr', 'es', 'de', 'ru']) {
    await page.goto('/');
    await page.locator('.language select').selectOption(lang);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await page.evaluate(async () => {
      await document.fonts.ready;
      const elements = [...document.querySelectorAll<HTMLElement>('body *')];
      const sizes = elements.map(el => parseFloat(getComputedStyle(el).fontSize) * 2);
      elements.forEach((el, i) => el.style.setProperty('--test-size', sizes[i] + 'px'));
    });
    await page.addStyleTag({ url: '/text-size.css' });
    const overflow = await page.evaluate(() =>
      [...document.querySelectorAll('body,.language,.intro,.filters,.district-list a,.articles,footer')]
        .filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.className));
    expect(overflow, lang).toEqual([]);
  }
});
