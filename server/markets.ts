import { DomUtils, parseDocument } from 'htmlparser2';
import type { Source } from './collector';

const regions: Record<string, string> = {
  difc: 'DIFC', downtown: 'Downtown Dubai', marina: 'Dubai Marina', jlt: 'Jumeirah Lake Towers',
  jvc: 'Jumeirah Village Circle', 'internet-city': 'Dubai Internet City', 'silicon-oasis': 'Dubai Silicon Oasis',
  'business-bay': 'Business Bay', 'palm-jumeirah': 'Palm Jumeirah', 'al-quoz': 'Al Quoz',
  'dubai-hills': 'Dubai Hills Estate', 'discovery-gardens': 'Discovery Gardens',
  'al-barsha': 'Al Barsha', deira: 'Deira',
};

// Local evaluation only. The dealer inventory is UAE-wide, never district-specific.
export const localMarkets: Source[] = [
  { name: 'Al Ain Class Motors', url: 'https://www.alainclass.com/cars/', format: 'dealer', kind: 'car' },
  { name: 'First Choice Cars · Sharjah', kind: 'car', format: 'firstChoice',
    url: 'https://www.firstchoicecars.com/buy-used-cars-uae' },
  { name: 'Carnab', kind: 'car', format: 'carnab', url: 'https://carnab.com/uae-en/buy-used-cars/1' },
  { name: 'fäm Properties', kind: 'apartment', district: 'discovery-gardens', format: 'fam',
    url: 'https://famproperties.com/properties-for-rent-in-discovery-gardens-dubai' },
  { name: 'Betterhomes Villas', kind: 'apartment', district: 'al-quoz', format: 'rentals',
    url: 'https://www.bhomes.com/en/rent/villa/uae/dubai/al-quoz' },
  ...Object.keys(regions).map((district): Source => ({
    name: 'haus & haus', kind: 'apartment', district, format: 'haus',
    url: 'https://www.hausandhaus.com/residential_lettings.xml',
  })),
  ...Object.entries(regions).map(([district, region]): Source => ({
    name: 'Betterhomes', kind: 'apartment', district, format: 'rentals',
    url: 'https://www.bhomes.com/en/rent/apartment/uae/dubai/' + region.toLowerCase().replaceAll(' ', '-'),
  })),
];

const { findAll, findOne, textContent } = DomUtils;

// Preserve word boundaries between adjacent price, period and status elements.
function cardText(card: ReturnType<typeof findAll>[number]) {
  return DomUtils.filter(node => node.type === 'text', card.children).map(node => textContent(node)).join(' ');
}

// Require the public rental card and the structured offer to agree on both
// the direct destination and the annual price. Ignore recommendations.
export function rentalRecords(html: string, district: string) {
  const doc = parseDocument(html);
  const annual = new Map<string, number>();
  for (const card of findAll(el => el.name === 'a' && !!el.attribs.href, doc.children)) {
    const href = card.attribs.href;
    if (!href.startsWith('/en/property/')) continue;
    const label = cardText(card);
    const price = label.match(/([\d,]+)\s*\/\s*year\b/i);
    if (price) annual.set('https://www.bhomes.com' + href, Number(price[1].replaceAll(',', '')));
  }
  const scripts = findAll(el => el.name === 'script' && el.attribs.type === 'application/ld+json', doc.children);
  for (const script of scripts) {
    let list;
    try { list = JSON.parse(textContent(script)); } catch { continue; }
    if (list?.['@type'] !== 'ItemList' || !Array.isArray(list.itemListElement)) continue;
    const records = [];
    for (const entry of list.itemListElement) {
      const item = entry?.item;
      const address = item?.location?.address;
      const offer = item?.offers;
      if (item?.['@type'] !== 'RealEstateListing' || address?.addressLocality !== 'Dubai'
          || address.addressRegion !== regions[district] || !annual.has(item.url)
          || annual.get(item.url) !== offer?.price) continue;
      records.push({ title: item.name, url: item.url, price: offer.price, priceCurrency: offer.priceCurrency,
        period: 'year', availability: offer.availability, validThrough: offer.validThrough });
    }
    if (list.itemListElement.length && !records.length) throw new Error('No matching annual rental cards');
    return records;
  }
  throw new Error('Missing rental list');
}

export function dealerRecords(html: string) {
  const doc = parseDocument(html);
  const grid = findOne(el => el.attribs['data-type'] === 'product' && el.attribs['data-sold'] === 'false', doc.children);
  if (!grid) throw new Error('Missing available inventory');
  const records = [];
  for (const card of findAll(el => el.name === 'a' && !!el.attribs.href, grid.children)) {
    const part = (name: string) => findOne(el => el.attribs.class?.split(/\s+/).includes(name), card.children);
    const title = part('title');
    const price = part('price');
    if (!title || !price || !findOne(el => el.attribs.href === '#i-dirham', price.children)) continue;
    const amount = textContent(price).trim();
    const label = cardText(card);
    if (!/^\d{1,3}(,\d{3})+$/.test(amount) || /\b(sold|reserved)\b/i.test(label)) continue;
    const year = label.match(/\b(?:19|20)\d{2}\b/)?.[0];
    const model = textContent(title).trim().replace(/\s+/g, ' ');
    if (model) records.push({ title: year ? year + ' ' + model : model, url: card.attribs.href,
      price: Number(amount.replaceAll(',', '')), priceCurrency: 'AED' });
  }
  if (!records.length) throw new Error('No priced vehicles');
  return records;
}

// These catalogues expose IDs in a public ItemList. Only inspect items that
// also appear as links on that page. The collector restricts the origin/path.
function schemas(doc: ReturnType<typeof parseDocument>) {
  const items = [];
  for (const node of findAll(el => el.name === 'script' && el.attribs.type === 'application/ld+json', doc.children)) {
    try { items.push(JSON.parse(textContent(node))); } catch { /* Ignore unrelated metadata. */ }
  }
  return items;
}

export const affordableLimit = 60_000;

type Catalogue = 'fam' | 'carnab' | 'firstChoice';
type Candidate = { title: string; url: string; price?: number };

export function catalogue(html: string, provider: Catalogue) {
  const doc = parseDocument(html);
  const list = schemas(doc).find(v => v?.['@type'] === 'ItemList');
  if (!Array.isArray(list?.itemListElement) || list.itemListElement.length > 100) throw new Error('Missing catalogue');
  const links = new Map(findAll(el => el.name === 'a' && !!el.attribs.href, doc.children)
    .map(a => [a.attribs.href, a]));
  const candidates: Candidate[] = [];
  for (const entry of list.itemListElement) {
    if (entry?.['@type'] !== 'ListItem') continue;
    const item = provider === 'firstChoice' ? entry.item : entry;
    if (typeof item?.url !== 'string' || !URL.canParse(item.url)) continue;
    const card = links.get(item.url) ?? links.get(new URL(item.url).pathname);
    if (!card) continue;
    let price: number | undefined;
    if (provider === 'firstChoice') {
      if (item['@type'] !== 'Car' || item.itemCondition !== 'https://schema.org/UsedCondition'
          || item.offers?.availability !== 'https://schema.org/InStock'
          || item.offers.priceCurrency !== 'AED' || item.offers.url !== item.url) continue;
      price = item.offers.price;
    } else if (provider === 'carnab') {
      const label = cardText(card);
      const amount = label.match(/Full Price\s+AED\s+([\d,]+)/i);
      if (!amount || /\b(sold|reserved|booked)\b/i.test(label)) continue;
      price = Number(amount[1].replaceAll(',', ''));
    }
    if (provider !== 'fam' && (!Number.isSafeInteger(price) || price! <= 0 || price! > affordableLimit)) continue;
    candidates.push({ url: item.url, title: item.name, price });
  }
  return candidates;
}

export function detailOffer(html: string, item: Candidate, district?: string) {
  for (const record of schemas(parseDocument(html))) {
    const offer = record?.offers;
    if (record?.name !== item.title || offer?.priceCurrency !== 'AED'
        || offer.availability !== 'https://schema.org/InStock') continue;
    if (district) {
      const address = record.about?.address;
      const rate = offer.priceSpecification;
      if (record.url !== item.url || record['@type'] !== 'RealEstateListing' || record.about?.['@type'] !== 'Apartment'
          || address?.addressLocality !== regions[district] || address.addressRegion !== 'Dubai'
          || rate?.unitCode !== 'ANN' || rate.priceCurrency !== 'AED' || rate.price !== offer.price) continue;
    } else {
      const types = [record['@type']].flat();
      if (!types.includes('Car') || record.itemCondition !== 'https://schema.org/UsedCondition'
          || (record.url ?? record['@id']?.split('#')[0]) !== item.url
          || offer.url !== item.url || Number(offer.price) !== item.price) continue;
    }
    return { title: item.title, url: item.url, price: offer.price, priceCurrency: 'AED',
      vatIncluded: offer.priceSpecification?.valueAddedTaxIncluded,
      period: district ? 'year' : undefined, validThrough: offer.validThrough ?? offer.priceValidUntil };
  }
}

export function matchesRental(html: string, row: { url: string; priceAED?: number; title: string },
                              district: string) {
  return schemas(parseDocument(html)).some(item => {
    const address = item?.location?.address;
    const offer = item?.offers;
    return item?.['@type'] === 'RealEstateListing' && item.url === row.url && item.name?.trim() === row.title
      && address?.addressLocality === regions[district] && address.addressRegion === 'Dubai'
      && offer?.availability === 'https://schema.org/InStock' && offer.priceCurrency === 'AED'
      && offer.price === row.priceAED && offer.priceSpecification?.unitText === 'Yearly';
  });
}

export function matchesDealer(html: string, row: { url: string; title: string; priceAED?: number }) {
  return schemas(parseDocument(html)).some(car => car?.['@type'] === 'Vehicle' && car.url === row.url
    && [car.name, car.vehicleModelDate + ' ' + car.name].includes(row.title)
    && car.offers?.availability === 'https://schema.org/InStock'
    && car.offers.priceCurrency === 'AED' && car.offers.price === row.priceAED);
}

export function hausPath(path: string, district: string) {
  const area = regions[district]?.toLowerCase().replaceAll(' ', '-');
  return !!area && /^\/properties\/to-rent\/in-dubai\/(?:\d+-bedroom-|studio-)?apartment-to-rent-in-[a-z0-9-]+\/\d+\/$/.test(path)
    && path.split('/')[4].endsWith('-' + area + '-dubai');
}

export function hausIndex(xml: string) {
  const doc = parseDocument(xml, { xmlMode: true });
  const locations = findAll(el => el.name === 'loc', doc.children);
  if (!locations.length || locations.length > 10000) throw new Error('Missing rental sitemap');
  // IDs are a tie-breaker when the provider regenerates all timestamps together.
  return [...new Set(locations.map(node => textContent(node).trim()))]
    .sort((a, b) => Number(b.split('/').at(-2)) - Number(a.split('/').at(-2)));
}

export function hausOffer(html: string, url: string, district: string) {
  const doc = parseDocument(html);
  const canonical = findOne(el => el.name === 'link' && el.attribs.rel === 'canonical', doc.children);
  const price = findOne(el => el.attribs.class === 'property-price', doc.children);
  const heading = findOne(el => el.name === 'h1', doc.children);
  if (canonical?.attribs.href !== url || !price || !heading) return;
  const amount = textContent(price).trim().match(/^AED\s*([\d,]+)\s*PA$/i);
  const title = textContent(heading).trim().replace(/\s+/g, ' ');
  const flat = schemas(doc).find(item => item?.['@type'] === 'Apartment');
  if (!amount || !flat || typeof flat.address !== 'string'
      || !flat.address.endsWith(', ' + regions[district] + ', Dubai')
      || title !== flat.identifier + ' in ' + flat.address
      || !flat.description?.includes('long_term to rent') || !flat.description.includes('at AED' + amount[1] + '.')) return;
  const body = findOne(el => el.name === 'body', doc.children);
  if (!body || /\b(let agreed|already rented|no longer available|property unavailable)\b/i.test(cardText(body))) return;
  // Reject contradictory agency copy even when the page title and schema agree.
  const description = findOne(el => el.attribs.class === 'property-long-description', body.children);
  const beds = description && cardText(description).match(/\b(one|two|three|four|five|six|seven|eight|\d+)[ -]bed(?:room)?s?\b/i);
  if (beds) {
    const count = Number(beds[1]) || ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'].indexOf(beds[1].toLowerCase()) + 1;
    if (count !== flat.numberOfBedrooms) return;
  }
  const area = cardText(body).match(/\bBUA:\s*([\d,.]+)\s*sq\.ft/i);
  return { title: area ? title + ' · ' + area[1] + ' ft²' : title, url,
    price: Number(amount[1].replaceAll(',', '')), priceCurrency: 'AED', period: 'year' };
}
