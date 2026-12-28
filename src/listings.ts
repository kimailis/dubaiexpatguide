export type ListingKind = 'job' | 'apartment' | 'car';

export interface Listing {
  kind: ListingKind;
  title: string;
  url: string;
  source: string;
  checkedAt: number;
  district?: string;
  priceAED?: number;
  expiresAt?: number;
}

// Keep local examples usable when an API response contains malformed rows.
export function isListing(value: unknown): value is Listing {
  if (!value || typeof value !== 'object') return false;
  const row = value as Partial<Listing>;
  if (typeof row.title !== 'string' || !row.title.trim() || typeof row.source !== 'string' || !row.source.trim()
      || typeof row.checkedAt !== 'number' || !Number.isFinite(new Date(row.checkedAt).getTime())
      || typeof row.url !== 'string') return false;
  try {
    const url = new URL(row.url);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
  } catch { return false; }
  return (row.kind === 'job' && row.priceAED === undefined) || ((row.kind === 'car' || row.kind === 'apartment')
    && typeof row.priceAED === 'number' && Number.isFinite(row.priceAED) && row.priceAED > 0);
}
