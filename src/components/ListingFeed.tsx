import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isCurrent, isListing, type Listing } from '../listings';

type RefreshInfo = { intervalHours: number | null; succeeded: number | null; total: number; lastAttempt: string | null };

export function useListings(path: string) {
  const [listings, setListings] = useState<Listing[]>([]);
  const [refresh, setRefresh] = useState<RefreshInfo>();
  const [state, setState] = useState<'loading' | 'ready' | 'offline'>('loading');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let controller: AbortController | undefined;
    let stopped = false;
    async function load() {
      if (controller) return;
      controller = new AbortController();
      const request = controller;
      const timeout = setTimeout(() => {
        if (!stopped) setState('offline');
        request.abort();
      }, 10_000);
      try {
        const response = await fetch(path, { signal: request.signal });
        if (!response.ok) throw new Error('Feed unavailable');
        const json = await response.json();
        if (!Array.isArray(json.listings)) throw new Error('Invalid feed');
        if (stopped || request.signal.aborted) return;
        setListings(json.listings.filter(isListing).filter((row: Listing) => isCurrent(row)));
        setRefresh(json.refresh);
        setState('ready');
      } catch {
        if (!stopped) setState('offline');
      } finally {
        clearTimeout(timeout);
        controller = undefined;
      }
    }
    // The API reads an in-memory snapshot. Browser visits never start the worker.
    function expire() {
      setListings(rows => rows.some(item => !isCurrent(item)) ? rows.filter(item => isCurrent(item)) : rows);
    }
    void load();
    const poll = setInterval(load, 5 * 60_000);
    const clock = setInterval(expire, 60_000);
    window.addEventListener('focus', expire);
    return () => {
      stopped = true;
      controller?.abort();
      clearInterval(poll);
      clearInterval(clock);
      window.removeEventListener('focus', expire);
    };
  }, [path, retry]);
  return { listings, state, refresh, reload() { setState('loading'); setRetry(n => n + 1); } };
}

export function ListingFeed({ rows, title, areas }: {
  rows: Listing[]; title?: string; areas?: Map<string, string>;
}) {
  const { t, i18n } = useTranslation();
  const [limit, setLimit] = useState(10);
  const feed = useRef<HTMLElement>(null);
  const next = useRef<number | null>(null);
  useEffect(() => {
    if (next.current !== null) {
      feed.current?.querySelectorAll('a')[next.current]?.focus();
      next.current = null;
    }
  }, [limit]);
  const date = new Intl.DateTimeFormat(i18n.language, {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dubai',
  });
  if (!rows.length) return null;
  return (
    <section className="feed" ref={feed}>
      {title && <h2>{title} <span>({rows.length})</span></h2>}
      {rows.slice(0, limit).map(item => (
        <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer">
          <span className="provider">{[areas?.get(item.district), item.source].filter(Boolean).join(' · ')}</span>
          <strong lang="en">{item.kind === 'apartment' ? item.title.replace(/\s*\|\s*/g, ', ') : item.title}</strong>
          {item.priceAED && <b><span>{item.priceAED.toLocaleString(i18n.language)} AED
            {item.kind === 'apartment' && ' ' + t('modal_yr')}</span>
            {item.vatIncluded !== undefined && <small>{t(item.vatIncluded ? 'vat_included' : 'vat_extra')}</small>}
          </b>}
          <small className="listing-dates">
            {!!item.updatedAt && <span>{t('updated')} <time dateTime={new Date(item.updatedAt).toISOString()}>{date.format(item.updatedAt)}</time></span>}
            <span>{t('checked')} <time dateTime={new Date(item.checkedAt).toISOString()}>{date.format(item.checkedAt)}</time></span>
          </small>
          <ArrowUpRight size={20} />
        </a>
      ))}
      {rows.length > limit &&
        <button type="button" className="more-listings" onClick={() => {
          next.current = limit;
          setLimit(limit + 10);
        }}>
          <ArrowDown size={17} /> {t('show_more')} ({limit} / {rows.length})
        </button>}
    </section>
  );
}
