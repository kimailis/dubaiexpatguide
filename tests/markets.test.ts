import assert from 'node:assert/strict';
import test from 'node:test';
import { collect, parseListings, sources } from '../server/collector';
import { districts, resolveDistrict } from '../server/districts';
import { localMarkets } from '../server/markets';
import { isPublicAddress } from '../server/download';

const dealer = localMarkets[0];
const marina = localMarkets.find(s => 'format' in s && s.format === 'rentals' && s.district === 'marina')!;

test('local feeds cover all districts and are separate from public defaults', () => {
  assert.deepEqual(new Set(localMarkets.flatMap(s => 'district' in s && s.district ? [s.district] : [])),
    new Set(districts.keys()));
  assert.ok(sources(undefined, districts).every(s => 'board' in s));
});

test('rental prices require matching annual cards and district-specific direct URLs', () => {
  function rental(url: string, region: string) {
    return { item: { '@type': 'RealEstateListing', name: 'Studio', url: 'https://www.bhomes.com' + url,
      location: { address: { addressLocality: 'Dubai', addressRegion: region } },
      offers: { price: 75000, priceCurrency: 'AED' } } };
  }
  const list = { '@type': 'ItemList', itemListElement: [
    rental('/en/property/one', 'Dubai Marina'), rental('/en/property/two', 'DIFC'),
    rental('/en/property/three', 'Dubai Marina'), rental('/en/property/four', 'Dubai Marina'),
  ] };
  const body = '<script type="application/ld+json">' + JSON.stringify(list) + '</script>' +
    '<a href="/en/property/one"><span>75,000</span><span>/ <!-- -->year</span><span>Studio</span></a>' +
    '<a href="/en/property/two">75,000/year</a><a href="/en/property/three">75,000/month</a>' +
    '<a href="/en/property/four">85,000/year</a>';
  const rows = parseListings(marina, body);
  assert.deepEqual(rows.map(r => [r.url, r.priceAED, r.district]), [['https://www.bhomes.com/en/property/one', 75000, 'marina']]);
  assert.equal(resolveDistrict('difc', rows)?.data.listings.length, 0);
  assert.throws(() => parseListings(marina, '<html></html>'));
});

test('dealer cards require a direct link, dirham amount and available vehicle', () => {
  const car = '<a href="/cars/demo/"><div class="title">Example</div><span>2025</span>' +
    '<div class="price"><svg><use href="#i-dirham"></use></svg>90,000</div></a>';
  const page = '<div data-type="product" data-sold="false">' + car + car +
    car.replace('/cars/demo/', '/cars/') + car.replace('Example', 'Sold').replace('demo', 'sold') +
    car.replace('demo', 'other').replace('#i-dirham', '#usd') + '</div>';
  const rows = parseListings(dealer, page);
  assert.deepEqual(rows.map(r => [r.title, r.priceAED, r.url]), [
    ['2025 Example', 90000, 'https://www.alainclass.com/cars/demo/'],
  ]);
  assert.throws(() => parseListings(dealer, page.replace('false', 'true')));
});

test('job update dates, deadlines and matching job IDs survive collection', () => {
  const now = Date.parse('2026-01-06T00:00:00Z');
  const source = sources(undefined, districts)[0];
  const job = (id: number) => ({ title: 'Role', id, location: { name: 'Dubai' },
    updated_at: '2026-01-04T00:00:00Z', absolute_url: 'https://job-boards.greenhouse.io/careem/jobs/' + id });
  const rows = parseListings(source, JSON.stringify({ jobs: [
    { ...job(1), application_deadline: '2026-01-07T00:00:00Z' },
    { ...job(2), updated_at: '2026-01-05T00:00:00Z' },
    { ...job(3), application_deadline: '2026-01-05T00:00:00Z' }, { ...job(4), id: 5 },
  ] }), now);
  assert.equal(rows.length, 2);
  assert.ok(rows[0].url.endsWith('/2'));
  assert.equal(rows[0].updatedAt, now - 86400000);
  assert.equal(resolveDistrict('difc', rows, now + 86400000)?.data.listings.length, 1);
});

test('direct worker connections require public addresses and valid robots policies', async () => {
  for (const address of ['127.0.0.1', '192.168.0.1', '::1', 'fe80::1', '10.0.0.2', '::ffff:127.0.0.1']) {
    assert.equal(isPublicAddress(address), false);
  }
  assert.equal(isPublicAddress('1.1.1.1'), true);
  await assert.rejects(collect(dealer, async () => '<html>Unavailable</html>'), /robots/);
});
