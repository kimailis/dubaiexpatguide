import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Clock3, SlidersHorizontal } from 'lucide-react';
import type { District } from '../types';
import { ResourceLink } from './MovingChecklist';
import { useListings, ListingFeed } from './ListingFeed';
import Cover from './Cover';
import SearchField from './SearchField';
import NativeSelect from './NativeSelect';

const categories = {
  rentals: { kind: 'apartment', tips: ['broker', 'lease', 'power'], prices: [50000, 70000, 90000, 120000, 150000, 200000] },
  cars: { kind: 'car', tips: ['car'], prices: [20000, 30000, 40000, 50000, 60000] },
  jobs: { kind: 'job', tips: ['work', 'visa'], prices: [] },
} as const;
export type Category = keyof typeof categories;

type Props = { category: Category; districts: District[] };

// All three tabs use the same snapshot. Reset the filters without refetching it.
export default function Marketplace(props: Props) {
  const feed = useListings('/api/listings');
  return <MarketResults key={props.category} {...props} feed={feed} />;
}

function MarketResults({ category, districts, feed }: Props & { feed: ReturnType<typeof useListings> }) {
  const { t, i18n } = useTranslation();
  const { refresh, listings, state, reload } = feed;
  const { kind, tips, prices } = categories[category];
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('');
  const [budget, setBudget] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const areas = new Map(districts.map(d => [d.id, d.name]));
  const offers = listings.filter(row => row.kind === kind);
  const groups = kind === 'apartment' ? [...areas] :
    [...new Set(offers.map(row => row.source))].sort().map(source => [source, source]);
  const groupOptions = groups.map(([id, label]) => ({ id, label }));
  if (group && !groupOptions.some(option => option.id === group)) groupOptions.unshift({ id: group, label: group });
  const groupLabel = t('all_' + category);
  const limitLabel = t(kind === 'car' ? 'max_price' : 'any');
  const terms = query.toLowerCase().trim().split(/\s+/);
  const matches = offers.filter(row => {
    if (group && group !== (kind === 'apartment' ? row.district : row.source)) return false;
    if (budget && row.priceAED > Number(budget)) return false;
    const text = [row.title, row.source, areas.get(row.district)].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  }).sort((a, b) => kind === 'job' ? (b.updatedAt ?? 0) - (a.updatedAt ?? 0) : a.priceAED - b.priceAED);
  const last = Date.parse(refresh?.lastAttempt ?? '');
  const overdue = refresh?.intervalHours === 12 && Date.now() - last > 13 * 3600_000;
  const partial = refresh?.succeeded != null && refresh.succeeded < refresh.total;
  const reset = () => { setQuery(''); setGroup(''); setBudget(''); input.current?.focus(); };
  return (
    <div className="market">
      <Cover name={category}>
        <h1>{t('title_' + category)}</h1>
        <p>{t('intro_' + category)}</p>
      </Cover>
      <div className="filters market-filters">
        <SearchField label={t('search_' + category)} value={query} onChange={setQuery} inputRef={input} />
        <label className="filter-select" data-active={!!group}>
          <SlidersHorizontal size={17} />
          <NativeSelect label={groupLabel} value={group} onChange={setGroup}
            options={[{ id: '', label: groupLabel }, ...groupOptions]} />
        </label>
        {kind !== 'job' &&
          <label className="filter-select" data-active={!!budget}>
            <NativeSelect label={limitLabel} value={budget} onChange={setBudget}
              options={[{ id: '', label: limitLabel }, ...prices.map(price => ({
                id: String(price), label: '≤ ' + price.toLocaleString(i18n.language) + ' AED',
              }))]} />
          </label>}
      </div>
      <div className="offers">
        <div className="result-heading">
          <span role="status">{state === 'loading' ? <span className="pending">{t('loading')}</span> : t('matches', { count: matches.length })}</span>
          {(query || group || budget) && <button className="reset" onClick={reset}>{t('reset')}</button>}
          {refresh?.intervalHours === 12 && <span className="schedule"><Clock3 size={15} /> {t('schedule')}</span>}
        </div>
        {(state === 'offline' || partial || overdue) && <p className="notice" role="status">
          {state === 'offline' ? t('offline') : t('partial')}
          {state === 'offline' && <button className="reset" onClick={reload}>{t('retry')}</button>}
        </p>}
        {state === 'ready' && !matches.length && <p className="notice">{t(offers.length ? 'no_matches' : 'no_offers')}</p>}
        <ListingFeed key={JSON.stringify([query, group, budget])} rows={matches} areas={areas} />
      </div>
      <aside>
        <h2>{t('before_' + category)}</h2>
        {tips.map(id => <div key={id}><p>{t('step_' + id)}</p><ResourceLink id={id} /></div>)}
        <p>{t('confirm_offers')}</p>
        {Number.isFinite(last) && <p>{t('last_check')}<br />
          <time dateTime={refresh.lastAttempt}>{new Date(last).toLocaleString(i18n.language, {
            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai',
          })} · Dubai</time>
        </p>}
      </aside>
    </div>
  );
}
