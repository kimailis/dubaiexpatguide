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
