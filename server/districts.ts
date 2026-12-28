import { open, rename, writeFile, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { DUBAI_DISTRICTS } from '../src/data';
import { EXTENDED_DISTRICTS } from '../src/extendedData';
import { sanitizeDistrictData, fallbackCars } from '../src/realLinks';
import type { Listing } from '../src/listings';
import { collect, safeLink, validText, type Source } from './collector';

export const districts = new Map([...DUBAI_DISTRICTS, ...EXTENDED_DISTRICTS].map(d => [d.id, d]));
const baseline = new Map([...districts].map(([id, d]) => {
  const data = sanitizeDistrictData(id, d);
  if (!data.cars.length) data.cars = fallbackCars(id);
  return [id, data];
}));

export function resolveDistrict(id: string, snapshot: Listing[], now = Date.now()) {
  const fallback = baseline.get(id);
  if (!fallback) return;
  const listings = snapshot.filter(item => (!item.district || item.district === id)
    && item.checkedAt <= now && now - item.checkedAt < 48 * 3600_000
    && (item.expiresAt === undefined || item.expiresAt > now));
  return { source: listings.length ? 'feeds' : 'static', data: { ...fallback, listings } };
}

export async function readSnapshot(file: string, sources: Source[]): Promise<Listing[]> {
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
    if (!Array.isArray(db?.listings) || db.listings.length > sources.length * 100) return [];
    const now = Date.now();
    const rows: Listing[] = [];
    for (const row of db.listings) {
      if (!validText(row?.title) || !Number.isSafeInteger(row.checkedAt) || row.checkedAt <= 0 || row.checkedAt > now
        || (row.expiresAt !== undefined && !Number.isSafeInteger(row.expiresAt))) continue;
      const source = sources.find(s => s.name === row.source && !!row.url && safeLink(s, row.url) === row.url);
      if (!source) continue;
      // Return only data fields belonging to the configured source type.
      const base = { title: row.title, source: source.name, checkedAt: row.checkedAt, url: row.url };
      if ('board' in source) {
        if (row.kind === 'job' && !row.district) rows.push({ ...base, kind: 'job' });
      } else if (row.kind === source.kind && row.district === source.district &&
                 Number.isFinite(row.priceAED) && row.priceAED > 0) {
        rows.push({ ...base, kind: source.kind, district: source.district, priceAED: row.priceAED, expiresAt: row.expiresAt });
      }
    }
    return rows;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') console.warn('Invalid or unreadable listing cache');
    return [];
  }
}

export async function refresh(file: string, sources: Source[], getListings = collect) {
  const previous = await readSnapshot(file, sources);
  const listings = new Map<string, Listing>();
  let updated = 0;
  for (const source of sources) {
    try {
      const rows = await getListings(source);
      for (const item of rows) listings.set(item.url, item);
      console.log(source.name, rows.length, 'listings');
      updated++;
    } catch (err) {
      console.warn('Feed unavailable', source.name, (err as Error).name);
      for (const row of previous) {
        if (row.source === source.name && safeLink(source, row.url)) listings.set(row.url, row);
      }
    }
  }
  // Publish a single snapshot. Concurrent readers never see an incomplete file.
  if (updated) {
    const temp = file + '.' + randomUUID();
    try {
      await writeFile(temp, JSON.stringify({ listings: [...listings.values()] }), { mode: 0o600, flag: 'wx' });
      await rename(temp, file);
    } finally {
      await unlink(temp).catch(() => {});
    }
  }
  return updated;
}
