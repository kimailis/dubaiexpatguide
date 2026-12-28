import { isIP } from 'node:net';
import { Parser } from 'htmlparser2';
import robotsParser from 'robots-parser';
import { setTimeout as wait } from 'node:timers/promises';
import type { Listing } from '../src/listings';

export type Source = { name: string; board: string } | {
  name: string;
  url: string;
  kind: 'car' | 'apartment';
  district: string;
  format: 'json' | 'jsonld';
};

export function sources(config: string | undefined, districts: ReadonlyMap<string, unknown>): Source[] {
  const extra = JSON.parse(config || '[]');
  if (!Array.isArray(extra) || extra.length > 20) throw new Error('Invalid listing sources');
  const origins = new Set<string>();
  for (const item of extra) {
    const url = new URL(item.url);
    // Only operator-configured, public DNS origins. Restrict resolved network
    // destinations at the worker's egress boundary as well.
    const host = url.hostname.replace(/\.$/, '');
    if (!host.includes('.') || isIP(host) || host.startsWith('[') ||
        /\.(localhost|local|internal|home|lan)$/i.test(host)) {
      throw new Error('Listing sources require public DNS names.');
    }
    if (item.board !== undefined || !validText(item.name) || !districts.has(item.district)
      || !['car', 'apartment'].includes(item.kind) || !['json', 'jsonld'].includes(item.format)
      || url.protocol !== 'https:' || url.username || url.password || url.port || origins.has(url.origin)) {
      throw new Error('Invalid listing source. Use one approved HTTPS endpoint per origin.');
    }
    origins.add(url.origin);
  }
  return [{ name: 'Careem', board: 'careem' }, { name: 'Deliveroo', board: 'deliveroo' }, ...extra];
}

const agent = 'DubaiExpatGuideBot';
export const validText = (s: unknown): s is string => typeof s === 'string' && !!s.trim() && s.length <= 240;

async function download(url: string, robots = false) {
  const response = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
    headers: { 'User-Agent': agent + '/1.0' },
  });
  if (response.status !== 200 || !response.body) {
    await response.body?.cancel();
    if (robots && response.status === 404) return '';
    throw new Error('HTTP ' + response.status);
  }
  let size = 0;
  const chunks: Uint8Array[] = [];
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > (robots ? 512_000 : 4_000_000)) throw new Error('Response too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export async function collect(source: Source, get = download) {
  if ('board' in source) {
    const body = await get(`https://boards-api.greenhouse.io/v1/boards/${source.board}/jobs`);
    return parseListings(source, body);
  }
  // Only operator-approved pages. Never follow links, pagination or redirects.
  if (source.format === 'jsonld') {
    const url = new URL('/robots.txt', source.url).href;
    const rules = robotsParser(url, await get(url, true));
    const delay = Math.max(1, rules.getCrawlDelay(agent) ?? 0);
    if (!rules.isAllowed(source.url, agent) || delay > 30) throw new Error('Crawl not permitted');
    await wait(delay * 1000);
  }
  return parseListings(source, await get(source.url));
}

// Read structured records only. Do not execute scripts or infer missing prices.
function structuredItems(html: string): unknown[] {
  const items: unknown[] = [];
  function visit(value: any, depth = 0) {
    if (!value || depth > 6) return;
    if (Array.isArray(value)) value.forEach(v => visit(v, depth + 1));
    else if (value['@graph']) visit(value['@graph'], depth + 1);
    else if (value['@type'] === 'ItemList') visit(value.itemListElement, depth + 1);
    else if (value['@type'] === 'ListItem') visit(value.item, depth + 1);
    else if (['Car', 'Apartment'].includes(value['@type'])) items.push(value);
  }
  let json: string | null = null;
  const parser = new Parser({
    onopentag(tag, attrs) {
      if (tag === 'script' && attrs.type === 'application/ld+json') json = '';
    },
    ontext(text) { if (json !== null) json += text; },
    onclosetag(tag) {
      if (tag === 'script' && json !== null) {
        try { visit(JSON.parse(json)); } catch { /* Other page metadata may be malformed. */ }
        json = null;
      }
    },
  });
  parser.end(html);
  if (!items.length) throw new Error('No structured records');
  return items;
}

export function safeLink(source: Source, value: unknown) {
  if (typeof value !== 'string' || !value.trim() || value.length > 2048) return;
  try {
    const url = new URL(value, 'board' in source ? undefined : source.url);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return;
    if ('board' in source) {
      if (!['boards.greenhouse.io', 'job-boards.greenhouse.io'].includes(url.hostname)
        || !url.pathname.startsWith('/' + source.board + '/jobs/')) return;
    } else if (url.origin !== new URL(source.url).origin) return;
    url.hash = '';
    return url.href;
  } catch { return; }
}

export function parseListings(source: Source, body: string, checkedAt = Date.now()): Listing[] {
  const jobs = 'board' in source;
  const ld = !jobs && source.format === 'jsonld';
  const records = jobs ? JSON.parse(body)?.jobs : ld ? structuredItems(body) : JSON.parse(body);
  if (!Array.isArray(records) || records.length > 10000) throw new Error('Unexpected feed format');
  const results = new Map<string, Listing>();
  let understood = 0;
  for (const record of records) {
    const title = ld ? record?.name : record?.title;
    const url = safeLink(source, jobs ? record?.absolute_url : record?.url);
    if (!validText(title) || !url) continue;
    const base = { title: title.trim(), url, source: source.name, checkedAt };
    if (jobs) {
      const location = record.location?.name;
      if (!validText(location)) continue;
      understood++;
      if (!/\bDubai\b/i.test(location) || /\b(Abu Dhabi|Sharjah|Ajman)\b/i.test(title)) continue;
      results.set(url, { ...base, kind: 'job' });
      continue;
    }
    if (ld && record['@type'].toLowerCase() !== source.kind) continue;
    const offer = ld ? record.offers : record;
    if (!offer || offer.priceCurrency !== 'AED') continue;
    if (source.kind === 'apartment' && (ld ? offer.priceSpecification?.unitCode !== 'ANN' : offer.period !== 'year')) continue;
    const raw = offer.price ?? offer.priceSpecification?.price;
    if (typeof raw !== 'number' && !(typeof raw === 'string' && /^\d+(\.\d{1,2})?$/.test(raw))) continue;
    const priceAED = Number(raw);
    if (!Number.isFinite(priceAED) || priceAED <= 0) continue;
    const expiresAt = offer.validThrough ? Date.parse(offer.validThrough) : undefined;
    if (expiresAt !== undefined && !Number.isFinite(expiresAt)) continue;
    understood++;
    if (expiresAt !== undefined && expiresAt <= checkedAt) continue;
    if (offer.availability && !['InStock', 'OnlineOnly', 'LimitedAvailability'].includes(String(offer.availability).split('/').pop()!)) continue;
    results.set(url, { ...base, priceAED, expiresAt, kind: source.kind, district: source.district });
  }
  if (records.length && !understood) throw new Error('No usable records');
  return [...results.values()].slice(0, 100);
}
