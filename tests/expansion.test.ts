import test from 'node:test';
import assert from 'node:assert/strict';
import { collect, parseListings, safeLink, sources } from '../server/collector';
import { districts, resolveDistrict } from '../server/districts';
import { catalogue, detailOffer, hausIndex, hausOffer, localMarkets, matchesDealer, matchesRental } from '../server/markets';
import { matchesJob } from '../server/smart';
import { isCurrent, isListing } from '../src/listings';

const ld = (record: unknown) => '<script type="application/ld+json">' + JSON.stringify(record) + '</script>';
const list = (record: object) => ld({ '@type': 'ItemList', itemListElement: [{ '@type': 'ListItem', ...record }] });
const inStock = 'https://schema.org/InStock';
const used = 'https://schema.org/UsedCondition';
const carURL = 'https://carnab.com/uae-en/details/car-2021-1234abcd';

test('SmartRecruiters accepts only public, recent Dubai jobs with matching board, reference and destination', () => {
  const board = sources(undefined, districts).find(s => 'board' in s && s.board === 'AECOM2')!;
  const job = { id: '744000123456789', company: { identifier: 'AECOM2' }, name: 'Civil Engineer',
    location: { country: 'ae', city: 'Dubai' }, visibility: 'PUBLIC', defaultJobAd: true,
    ref: 'https://api.smartrecruiters.com/v1/companies/AECOM2/postings/744000123456789',
    releasedDate: '2026-01-02T00:00:00Z' };
  const now = Date.parse('2026-01-31T00:00:00Z');
  const parse = (edits: object) => parseListings(board, JSON.stringify({ content: [{ ...job, ...edits }] }), now);
  const [row] = parse({});
  assert.equal(row.url, 'https://jobs.smartrecruiters.com/AECOM2/' + job.id);
  assert.equal(isCurrent(row, now + 86400000), false);
  for (const changes of [{ location: { city: 'Abu Dhabi', country: 'ae' } }, { releasedDate: '2025-12-01' },
    { visibility: 'PRIVATE' }, { id: '123' }, { defaultJobAd: false }, { ref: 'https://example.com/' },
    { company: { identifier: 'other' } }, { releasedDate: '2026-02-01' }]) {
    assert.deepEqual(parse(changes), []);
  }
  assert.equal(safeLink(board, row.url + '?redirect=1'), undefined);
  assert.equal(safeLink(board, row.url.replace('AECOM2', 'other')), undefined);
  assert.ok(matchesJob('<title>AECOM Civil Engineer | SmartRecruiters</title>', row.title, true));
  assert.ok(!matchesJob('<title>AECOM Careers</title>', row.title, true));
  assert.ok(matchesJob('<title>Job Application for Civil Engineer at Firm</title>', row.title, false));
});

test('Carnab full cash price, vehicle condition, ID, availability and dealer detail must agree', () => {
  const title = 'Car 2021';
  const card = (label: string) => list({ url: carURL, name: title }) + '<a href="' + carURL + '">' + label + '</a>';
  for (const label of ['AED 850/month', 'Full Price AED 60,001', 'Reserved Full Price AED 30,000']) {
    assert.deepEqual(catalogue(card(label), 'carnab'), []);
  }
  const [item] = catalogue(card('AED 850/month Full Price AED 60,000'), 'carnab');
  const offer = { price: 60000, priceCurrency: 'AED', availability: inStock, url: carURL };
  const car = { '@type': ['Product', 'Car'], name: title, url: carURL, itemCondition: used, offers: offer };
  assert.equal(detailOffer(ld(car), item)?.price, 60000);
  for (const changes of [{ price: 850 }, { availability: 'SoldOut' }, { priceCurrency: 'USD' }, { url: carURL + '2' }]) {
    assert.equal(detailOffer(ld({ ...car, offers: { ...offer, ...changes } }), item), undefined);
  }
  assert.ok(!detailOffer(ld({ ...car, itemCondition: 'NewCondition' }), item));
  assert.ok(matchesDealer(ld({ ...car, '@type': 'Vehicle' }), { url: carURL, title, priceAED: 60000 }));
});

test('First Choice checks the direct vehicle, preserves VAT attribution and refuses unsafe targets', () => {
  const source = localMarkets.find(s => 'format' in s && s.format === 'firstChoice')!;
  const url = 'https://www.firstchoicecars.com/buy-used-cars-uae/car-2024-123';
  const offers = { price: 29000, priceCurrency: 'AED', availability: inStock, url,
    priceSpecification: { valueAddedTaxIncluded: false } };
  const car = { '@type': 'Car', name: '2024 Car', url, itemCondition: used, offers };
  const [item] = catalogue(list({ item: car }) + '<a href="' + url + '">Car</a>', 'firstChoice');
  const detail = ld({ ...car, url: undefined, '@id': url + '#vehicle', offers: { ...offers, price: '29000' } });
  const [row] = parseListings(source, JSON.stringify([detailOffer(detail, item)]));
  assert.equal(row.vatIncluded, false);
  assert.equal(row.priceAED, 29000);
  assert.ok(isListing(row));
  assert.ok(!isListing({ ...row, vatIncluded: 'false' }));
  for (const link of [url + '?q=x', url.replace('www.', 'other.'), url.replace('buy-used-cars-uae', 'account')]) {
    assert.equal(safeLink(source, link), undefined);
  }
});

test('annual lease details reject changed prices, a monthly rate or the wrong district', () => {
  const url = 'https://famproperties.com/discovery-gardens-dubai/building/1-bedroom-apartment-for-rent-123';
  const item = { url, title: 'One bedroom' };
  const address = { addressRegion: 'Dubai', addressLocality: 'Discovery Gardens' };
  const rate = { price: 72000, priceCurrency: 'AED' };
  const record = { '@type': 'RealEstateListing', name: item.title, url, about: { '@type': 'Apartment', address },
    offers: { ...rate, availability: inStock, priceSpecification: { ...rate, unitCode: 'ANN' } } };
  assert.ok(detailOffer(ld(record), item, 'discovery-gardens'));
  assert.ok(!detailOffer(ld(record), item, 'marina'));
  assert.ok(!detailOffer(ld(record).replace('ANN', 'MON'), item, 'discovery-gardens'));
  const page = ld({ ...record, location: { address }, offers: { ...record.offers, priceSpecification: { unitText: 'Yearly' } } });
  assert.ok(matchesRental(page, { ...item, priceAED: 72000 }, 'discovery-gardens'));
  assert.ok(!matchesRental(page, { ...item, priceAED: 75000 }, 'discovery-gardens'));
});

test('sitemap discovery is restricted to the right neighbourhood, canonical page, annual price and status', () => {
  const market = (district: string) => localMarkets.find(s => 'format' in s && s.format === 'haus' && s.district === district)!;
  const url = 'https://www.hausandhaus.com/properties/to-rent/in-dubai/1-bedroom-apartment-to-rent-in-tower-dubai-internet-city-dubai/123/';
  const xml = '<urlset><url><loc>' + url + '</loc></url><url><loc>' + url + '</loc></url></urlset>';
  assert.deepEqual(hausIndex(xml), [url]);
  const source = market('internet-city');
  assert.equal(safeLink(source, url), url);
  assert.equal(safeLink(market('marina'), url), undefined);
  assert.equal(safeLink(source, url.replace('www.hausandhaus.com', 'localhost')), undefined);
  const flat = { '@type': 'Apartment', address: 'Tower, Dubai Internet City, Dubai',
    numberOfBedrooms: 1, identifier: '1 bedroom apartment to rent', description: 'Apartment and long_term to rent at AED90,000.' };
  const page = '<html><head><link rel="canonical" href="' + url + '"></head><body>' + ld(flat)
    + '<h1>' + flat.identifier + ' in ' + flat.address + '</h1><p class="property-price">AED 90,000 PA</p></body></html>';
  const result = hausOffer(page, url, 'internet-city');
  assert.equal(result?.price, 90000);
  for (const invalid of [page.replace(' PA', ' PM'), page.replace('90,000 PA', '95,000 PA'),
    page.replace('</body>', '<div class="property-long-description">This two-bedroom flat</div></body>'),
    page.replace(url, url + '2'), page.replace('</body>', 'Let agreed</body>')]) {
    assert.equal(hausOffer(invalid, url, 'internet-city'), undefined);
  }
  const rows = parseListings(source, JSON.stringify([result]));
  assert.equal(resolveDistrict('internet-city', rows)?.data.listings.length, 1);
  assert.equal(resolveDistrict('marina', rows)?.data.listings.length, 0);
});

test('the crawler only visits eligible detail paths and drops removed jobs', async () => {
  const board = sources(undefined, districts)[0];
  const visited: string[] = [];
  const original = 'https://boards.greenhouse.io/careem/jobs/12?gh_jid=12';
  const output = await collect(board, async (url, robots) => {
    visited.push(url);
    if (robots) return 'User-agent: *\nAllow: /';
    if (url.startsWith('https://boards-api.greenhouse.io/')) {
      const job = { title: 'Analyst', location: { name: 'Dubai' } };
      return JSON.stringify({ jobs: [original, 'https://other.example/careem/jobs/13',
        'https://job-boards.greenhouse.io/careem/jobs/14'].map(absolute_url => ({ ...job, absolute_url })) });
    }
    if (url.endsWith('/12')) throw new Error('HTTP 410');
    return '<title>Job Application for Analyst at Careem</title>';
  });
  assert.deepEqual(visited, [
    'https://boards-api.greenhouse.io/v1/boards/careem/jobs',
    'https://job-boards.greenhouse.io/robots.txt',
    'https://job-boards.greenhouse.io/careem/jobs/12',
    'https://job-boards.greenhouse.io/careem/jobs/14',
  ]);
  assert.deepEqual(output.map(row => row.url), [visited.at(-1)]);
});
