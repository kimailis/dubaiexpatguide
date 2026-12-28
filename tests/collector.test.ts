import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { collect, parseListings, sources, type Source } from '../server/collector';
import { districts, readSnapshot, refresh, resolveDistrict } from '../server/districts';
import { MAP_POLYGONS } from '../src/mapPolygons';

const jobs = sources(undefined, districts)[0];
const property: Source = {
  name: 'Agency', url: 'https://agency.example/rentals', format: 'json', kind: 'apartment', district: 'difc',
};
const job = {
  title: 'Operations', location: { name: 'Dubai, UAE' },
  absolute_url: 'https://boards.greenhouse.io/careem/jobs/1',
};
const apartment = { title: 'One bedroom', url: '/flat', price: 85000, priceCurrency: 'AED', period: 'year' };

test('Greenhouse keeps Dubai jobs, validates links and deduplicates', () => {
  const body = JSON.stringify({ jobs: [
    job, job, { ...job, absolute_url: 'https://example.org/job' },
    { ...job, title: 'Sales - Abu Dhabi', absolute_url: job.absolute_url + '2' },
    { ...job, location: { name: 'London' }, absolute_url: job.absolute_url + '3' },
  ] });
  assert.deepEqual(parseListings(jobs, body, 10), [
    { kind: 'job', title: job.title, checkedAt: 10, source: 'Careem', url: job.absolute_url },
  ]);
  assert.throws(() => parseListings(jobs, '{}'));
  assert.deepEqual(parseListings(jobs, '{"jobs":[]}'), []);
});

test('rental feed requires annual AED prices and ignores off-site links or expired offers', () => {
  const rows = parseListings(property, JSON.stringify([
    apartment, { ...apartment, price: 0, url: '/free' }, { ...apartment, period: 'month', url: '/monthly' },
    { ...apartment, url: '//elsewhere.example/' }, { ...apartment, priceCurrency: 'USD', url: '/usd' },
    { ...apartment, validThrough: '2020-01-01', url: '/old' },
  ]));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].url, 'https://agency.example/flat');
  assert.equal(resolveDistrict('difc', rows)?.data.listings.length, 1);
  assert.equal(resolveDistrict('jlt', rows)?.data.listings.length, 0);
  assert.equal(resolveDistrict('difc', rows, Date.now() + 48 * 3600_000)?.source, 'static');
});

test('structured vehicle pages use only explicit schema.org offers', () => {
  const data = { '@type': 'Car', name: 'SUV', url: '/car', offers: { priceCurrency: 'AED', price: '51000' } };
  const page = '<script type="application/ld+json">' + JSON.stringify({
    '@type': 'ItemList', itemListElement: [{ '@type': 'ListItem', item: data }],
  }) + '</script>';
  const rows = parseListings({ ...property, format: 'jsonld', kind: 'car' }, page);
  assert.equal(rows[0].priceAED, 51000);
  assert.equal(rows[0].kind, 'car');
});

test('disallowed page is never fetched and invalid source configuration fails closed', async () => {
  const visited: string[] = [];
  await assert.rejects(collect({ ...property, format: 'jsonld' }, async url => {
    visited.push(url);
    return 'User-agent: *\nDisallow: /rentals';
  }));
  assert.deepEqual(visited, ['https://agency.example/robots.txt']);
  assert.throws(() => sources(JSON.stringify([{ ...property, district: 'unknown' }]), districts));
  assert.throws(() => sources(JSON.stringify([property, property]), districts));
});

test('partial refresh retains original timestamps, successful empty feeds clear removed jobs', async t => {
  const dir = await mkdtemp(join(process.cwd(), 'test-results-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'snapshot.json');
  await writeFile(file, 'invalid');
  assert.deepEqual(await readSnapshot(file, [jobs]), []);
  const initial = parseListings(jobs, JSON.stringify({ jobs: [job] }), 123);
  await refresh(file, [jobs], async () => initial);
  assert.equal(await refresh(file, [jobs, property], async source => {
    if (source === jobs) throw new Error('Unavailable');
    return [];
  }), 1);
  assert.deepEqual(await readSnapshot(file, [jobs]), initial);
  await refresh(file, [jobs], async () => []);
  assert.deepEqual(await readSnapshot(file, [jobs]), []);
});

test('every mapped district has offline examples with external HTTPS links', () => {
  assert.equal(districts.size, 14);
  assert.equal(resolveDistrict('unknown', []), undefined);
  for (const id of districts.keys()) {
    assert.ok(MAP_POLYGONS[id]);
    const { companies, apartments, cars } = resolveDistrict(id, [])!.data;
    assert.ok(companies.length && apartments.length && cars.length);
    for (const row of [...apartments, ...cars]) assert.match(row.link, /^https:\/\//);
  }
});

test('partner configuration requires public HTTPS hostnames', () => {
  for (const url of ['http://agency.example', 'https://localhost', 'https://127.0.0.1', 'https://agency.internal']) {
    assert.throws(() => sources(JSON.stringify([{ ...property, url }]), districts));
  }
  assert.deepEqual(sources(JSON.stringify([property]), districts).at(-1), property);
});

test('snapshot returns only known fields from matching sources with valid dates', async t => {
  const dir = await mkdtemp(join(process.cwd(), 'test-results-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'snapshot.json');
  const [row] = parseListings(jobs, JSON.stringify({ jobs: [job] }));
  await writeFile(file, JSON.stringify({ listings: [
    { ...row, extra: 'internal' }, { ...row, kind: 'car' }, { ...row, checkedAt: Date.now() + 60000 },
    { ...row, source: 'Other' }, { ...row, title: '' }, { ...row, url: 'https://other.example/' },
    { ...row, expiresAt: 'unknown' },
  ] }));
  assert.deepEqual(await readSnapshot(file, [jobs]), [row]);
});
