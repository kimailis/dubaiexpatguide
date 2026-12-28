export type ListingKind = 'job' | 'apartment' | 'car';

export interface Listing {
  kind: ListingKind;
  title: string;
  url: string;
  source: string;
  checkedAt: number;
  updatedAt?: number;
  district?: string;
  vatIncluded?: boolean;
  priceAED?: number;
  expiresAt?: number;
}

export function isCurrent(row: Listing, now = Date.now()) {
  return row.checkedAt <= now && now - row.checkedAt < 48 * 3600_000
    && (row.expiresAt === undefined || row.expiresAt > now);
}

// Keep local examples usable when an API response contains malformed rows.
export function isListing(value: unknown): value is Listing {
  if (!value || typeof value !== 'object') return false;
  const row = value as Partial<Listing>;
  if (typeof row.title !== 'string' || !row.title.trim() || typeof row.source !== 'string' || !row.source.trim()
      || typeof row.checkedAt !== 'number' || !Number.isFinite(new Date(row.checkedAt).getTime())
      || (row.updatedAt !== undefined && (!Number.isSafeInteger(row.updatedAt) || row.updatedAt > row.checkedAt))
      || (row.expiresAt !== undefined && !Number.isSafeInteger(row.expiresAt))
      || (row.vatIncluded !== undefined && typeof row.vatIncluded !== 'boolean')
      || typeof row.url !== 'string') return false;
  try {
    const url = new URL(row.url);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
  } catch { return false; }
  return (row.kind === 'job' && row.priceAED === undefined) || ((row.kind === 'car' || row.kind === 'apartment')
    && typeof row.priceAED === 'number' && Number.isFinite(row.priceAED) && row.priceAED > 0);
}
