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
