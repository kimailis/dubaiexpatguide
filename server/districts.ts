import { open, rename, writeFile, unlink } from 'node:fs/promises';
import { validAttempt, type Attempt } from './schedule';
import { randomUUID } from 'node:crypto';
import { DUBAI_DISTRICTS } from '../src/data';
import { EXTENDED_DISTRICTS } from '../src/extendedData';
import { sanitizeDistrictData, fallbackCars } from '../src/realLinks';
import { isCurrent, type Listing } from '../src/listings';
import { createCollector, safeLink, validText, type Source } from './collector';

export const districts = new Map([...DUBAI_DISTRICTS, ...EXTENDED_DISTRICTS].map(d => [d.id, d]));
const baseline = new Map([...districts].map(([id, d]) => {
  const data = sanitizeDistrictData(id, d);
  if (!data.cars.length) data.cars = fallbackCars(id);
  return [id, data];
}));

export function resolveDistrict(id: string, snapshot: Listing[], now = Date.now()) {
  const fallback = baseline.get(id);
  if (!fallback) return;
  const listings = snapshot.filter(item => (!item.district || item.district === id) && isCurrent(item, now));
  listings.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || (a.priceAED ?? 0) - (b.priceAED ?? 0));
  return { source: listings.length ? 'feeds' : 'static', data: { ...fallback, listings } };
}

export async function readSnapshot(file: string, sources: Source[]): Promise<Listing[]> {
  return (await readCache(file, sources)).listings;
}

export async function readCache(file: string, sources: Source[]): Promise<{ listings: Listing[]; attempt: Attempt | null }> {
  const empty = { listings: [], attempt: null };
  try {
    const handle = await open(file, 'r');
    let db;
    try {
      const info = await handle.stat();
      if (!info.isFile() || info.size > 16 * 1024 * 1024) throw new Error('Invalid cache file');
      db = JSON.parse(await handle.readFile('utf8'));
    } finally {
      await handle.close();
    }
    if (!Array.isArray(db?.listings) || db.listings.length > 4000) return empty;
    const now = Date.now();
    const rows: Listing[] = [];
    for (const row of db.listings) {
      if (!validText(row?.title) || !Number.isSafeInteger(row.checkedAt) || row.checkedAt <= 0 || row.checkedAt > now
        || (row.expiresAt !== undefined && !Number.isSafeInteger(row.expiresAt))) continue;
      const source = sources.find(s => s.name === row.source
        && ('board' in s || s.district === row.district) && !!row.url && safeLink(s, row.url) === row.url);
      if (!source) continue;
      // Return only data fields belonging to the configured source type.
      const base = { title: row.title, source: source.name, checkedAt: row.checkedAt, url: row.url };
      if ('board' in source) {
        if (row.kind !== 'job' || row.district) continue;
        if (row.updatedAt !== undefined && (!Number.isSafeInteger(row.updatedAt) || row.updatedAt > row.checkedAt)) continue;
        rows.push({ ...base, kind: 'job', ...(row.updatedAt && { updatedAt: row.updatedAt }),
          ...(row.expiresAt !== undefined && { expiresAt: row.expiresAt }) });
      } else if (row.kind === source.kind && row.district === source.district &&
                 Number.isFinite(row.priceAED) && row.priceAED > 0) {
        rows.push({ ...base, kind: source.kind, district: source.district,
          ...(source.format === 'firstChoice' && typeof row.vatIncluded === 'boolean' && { vatIncluded: row.vatIncluded }),
          priceAED: row.priceAED, expiresAt: row.expiresAt });
      }
    }
    return { listings: rows, attempt: validAttempt(db.attempt, now) ? db.attempt : null };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') console.warn('Invalid or unreadable listing cache');
    return empty;
  }
}

export async function refresh(file: string, sources: Source[], getListings = createCollector()) {
  const startedAt = Date.now();
  const previous = await readSnapshot(file, sources);
  const listings = new Map<string, Listing>();
  let updated = 0;
  // One queue per built-in host, with a single queue for custom sources.
  const groups = new Map<string, Source[]>();
  for (const source of sources) {
    const key = 'board' in source ? source.platform || 'greenhouse'
      : ['json', 'jsonld'].includes(source.format) ? 'custom' : new URL(source.url).origin;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(source);
  }
  await Promise.all([...groups.values()].map(async group => {
    for (const source of group) {
      const label = 'district' in source && source.district ? source.name + ' ' + source.district : source.name;
      try {
        const rows = await getListings(source);
        for (const item of rows) listings.set(item.url, item);
        console.log(label, rows.length, 'listings');
        updated++;
      } catch (err) {
        console.warn('Feed unavailable', label, (err as Error).name);
        for (const row of previous) {
          if (row.source === source.name && ('board' in source || row.district === source.district) && safeLink(source, row.url)) listings.set(row.url, row);
        }
      }
    }
  }));
  // Publish a single snapshot. Concurrent readers never see an incomplete file.
  // Record even an empty successful check. A total outage leaves existing
  // entries and their individual check times intact.
  const attempt = { startedAt, finishedAt: Date.now(), succeeded: updated, total: sources.length };
  const temp = file + '.' + randomUUID();
  try {
    await writeFile(temp, JSON.stringify({ listings: updated ? [...listings.values()] : previous, attempt }),
      { mode: 0o600, flag: 'wx' });
    await rename(temp, file);
  } finally {
    await unlink(temp).catch(() => {});
  }
  return updated;
}
