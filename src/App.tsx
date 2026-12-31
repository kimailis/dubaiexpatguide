import SearchField from './components/SearchField';
import NativeSelect from './components/NativeSelect';
import MovingChecklist from './components/MovingChecklist';
import Marketplace from './components/Marketplace';
import Skyline from './components/Skyline';
import Cover, { Photo } from './components/Cover';
import DistrictArt from './components/DistrictArt';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { districts, languages, switchLanguage } from './i18n';
import type { District } from './types';
import type { GuideArticle } from './guideData';
import DistrictModal from './components/DistrictModal';
import GuideModal from './components/GuideModal';
import MapPanel from './components/MapPanel';
import FooterModal, { type FooterModalType } from './components/FooterModal';
import {
  Sun, Moon, ArrowDownWideNarrow, Wallet, Check, Map as MapIcon, List, BookOpen, ChevronDown, PawPrint,
  ChevronRight, FunnelX,
  MapPinned,
  Briefcase,
  Car,
  Home,
  Globe2
} from 'lucide-react';

const navigation = [
  ['areas', MapPinned], ['rentals', Home], ['jobs', Briefcase], ['cars', Car], ['guides', BookOpen],
] as const;

function currentPage() {
  return navigation.find(([page]) => '#' + page === location.hash)?.[0] ?? 'areas';
}

export default function App() {
  const { t, i18n } = useTranslation();
  const [hoveredDistrict, setHoveredDistrict] = useState<District | null>(null);
  React.useEffect(() => {
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setHoveredDistrict(null);
    };
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  }, []);
  const [route, setRoute] = useState(location.hash);
  const [page, setPage] = useState(currentPage);
  const main = React.useRef<HTMLElement>(null);
  const nav = React.useRef<HTMLElement>(null);
  React.useLayoutEffect(() => {
    const bar = nav.current!;
    const reserveSpace = () => {
      const height = getComputedStyle(bar).position === 'fixed' ? bar.offsetHeight : 0;
      document.documentElement.style.setProperty('--nav-room', height + 'px');
    };
    const observer = new ResizeObserver(reserveSpace);
    observer.observe(bar);
    reserveSpace();
    return () => observer.disconnect();
  }, []);
  const changingPage = React.useRef(false);
  React.useEffect(() => {
    const followLink = () => {
      setRoute(location.hash);
      if (!location.hash.includes('/') && location.hash !== '#main') {
        changingPage.current = currentPage() !== page;
        setPage(currentPage());
      }
    };
    window.addEventListener('hashchange', followLink);
    return () => window.removeEventListener('hashchange', followLink);
  }, [page]);
  React.useLayoutEffect(() => {
    if (changingPage.current) {
      changingPage.current = false;
      window.scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
    }
  }, [route, page]);
  React.useEffect(() => {
    document.title = t(page === 'areas' ? 'headline' : page === 'guides' ? 'guides' : 'title_' + page) + ' · Dubai Expat Guide';
  }, [page, t]);
  const openDistrict = React.useCallback((d: District) => { location.hash = 'district/' + d.id; }, []);
  const closeDetails = () => {
    const hash = page === 'areas' ? '' : '#' + page;
    history.replaceState(null, '', location.pathname + location.search + hash);
    setRoute(hash);
  };
  const [activeFooterModal, setActiveFooterModal] = useState<FooterModalType | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [budget, setBudget] = useState('');
  const [size, setSize] = useState<'studio' | 'bed1' | 'bed2' | 'bed3' | 'bed4'>('bed1');
  const [pets, setPets] = useState(false);
  const [changing, setChanging] = useState(false);
  const [languageError, setLanguageError] = useState(false);
  const translatedGuidesData: GuideArticle[] = i18n.getResourceBundle(i18n.language, 'guide').items;
  const translatedData: District[] = i18n.getResourceBundle(i18n.language, 'data').items;
  const selectedDistrict = translatedData.find(d => route === '#district/' + d.id);
  const selectedGuide = translatedGuidesData.find(g => route === '#guide/' + g.id);

  const GuideTitle = page === 'guides' ? 'h2' : 'h3';
  const filteredDistricts = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return translatedData.filter((d, index) => {
      // Zero represents a missing estimate, so it can't satisfy a rent limit.
      if (budget && (!d.avgRent[size] || d.avgRent[size] > Number(budget))) return false;
      if (pets && (!d.petSituation.allowed || d.petSituation.friendlyRating < 4)) return false;
      return [d.id, d.name, d.arabicName, d.tagline, d.description, districts[index].name,
        ...d.majorAttractions, ...d.companies.map(c => c.name), ...districts[index].companies.map(c => c.name)]
        .some(text => text.toLowerCase().includes(query));
    });
  }, [translatedData, searchQuery, budget, size, pets]);

  const [wide, setWide] = useState(() => matchMedia('(min-width: 941px)').matches);
  React.useEffect(() => {
    const media = matchMedia('(min-width: 941px)');
    const change = () => setWide(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  const [showMap, setShowMap] = useState(false);
  const [dark, setDark] = useState(() => {
    try {
      const theme = localStorage.getItem('theme');
      if (theme) return theme === 'dark';
    } catch { /* Storage may be disabled. */ }
    return matchMedia('(prefers-color-scheme: dark)').matches;
  });
  React.useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0d171e' : '#f5f7f9');
  }, [dark]);
  const toggleTheme = () => {
    setDark(!dark);
    try { localStorage.setItem('theme', dark ? 'light' : 'dark'); } catch { /* Session only. */ }
  };
  const [byRent, setByRent] = useState(false);
  const displayed = byRent ? [...filteredDistricts].sort((a, b) =>
    (a.avgRent[size] || Number.MAX_SAFE_INTEGER) - (b.avgRent[size] || Number.MAX_SAFE_INTEGER)) : filteredDistricts;
  const search = React.useRef<HTMLInputElement>(null);
  const reset = () => {
    setByRent(false);
    setSize('bed1');
    setBudget('');
    setPets(false);
    setSearchQuery('');
    search.current?.focus();
  };
  const filtersActive = searchQuery || budget || pets || size !== 'bed1';
  const rentLimit = t(wide ? 'any' : 'compact_limit');
  const petLabel = t(wide ? 'map_pet_friendly' : 'compact_pets');

  return (
    <div className="shell">
      <a href="#main" className="skip-link">{t('skip')}</a>
      <header className="masthead">
        <div className="wrap">
          <a href="#" lang="en" className="brand" aria-label="Dubai Expat Guide">
            <svg viewBox="0 0 40 44" width="36" height="40" aria-hidden="true">
              <path fill="currentColor" d="M2 42V19a18 18 0 0136 0v23z" />
              <circle cx="20" cy="17" r="8" fill="var(--sun)" />
              <path stroke="var(--paper)" fill="none" strokeWidth="2" d="M2 28q9-4 18 0t18 0M2 34q9-4 18 0t18 0" />
            </svg>
            <span>Dubai <span>Expat Guide</span></span>
          </a>
          <nav ref={nav} className="primary" aria-label={t('navigation')}>
            {navigation.map(([id, Icon]) =>
              <a key={id} href={id === 'areas' ? '#' : '#' + id} aria-current={page === id ? 'page' : undefined}
                onClick={() => { if (page === id) window.scrollTo(0, 0); }}>
                <Icon size={19} /><span>{t('nav_' + id)}</span>
              </a>
            )}
          </nav>
          <label className="language">
            <Globe2 size={17} /><span>{i18n.language.toUpperCase()}</span><ChevronDown size={13} />
            <select aria-label={`${i18n.language.toUpperCase()} · ${t('language')}`} aria-busy={changing} value={i18n.language}
              onChange={async e => {
                if (changing) return;
                setChanging(true);
                setLanguageError(false);
                try { await switchLanguage(e.target.value); }
                catch { setLanguageError(true); }
                finally { setChanging(false); }
              }}>
              {Object.entries(languages).map(([id, name]) => <option key={id} lang={id} value={id}>{name}</option>)}
            </select>
          </label>
          <button className="theme-toggle" onClick={toggleTheme} aria-label={t(dark ? 'light' : 'dark')}>
            {dark ? <Sun size={20} /> : <Moon size={19} />}
          </button>
        </div>
      </header>
      {languageError && <p className="language-error" role="alert">{t('load_error')}</p>}
      <main id="main" tabIndex={-1} className="wrap" ref={main}>
        {page === 'areas' && <>
        <Cover name="districts">
          <h1>{t('headline')}</h1>
          <p>{t('intro')}</p>
        </Cover>
        <section aria-label={t('directory')}>
          <div className="filters district-filters">
            <SearchField label={t(wide ? 'search' : 'compact_search')} inputRef={search} value={searchQuery} onChange={setSearchQuery} />
            <button aria-label={t(showMap ? 'list' : 'map_view')} className="switch-view" aria-controls="district-results" onClick={() => setShowMap(!showMap)}>
              {showMap ? <List size={18}/> : <MapIcon size={18}/>} <span>{t(showMap ? 'list' : 'map_view')}</span>
            </button>
            <label className="filter-select rooms" data-active={size !== 'bed1'}>
              <Home size={18} />
              <NativeSelect label={t('rooms')} value={size} onChange={id => setSize(id as typeof size)}
                options={['studio', 'bed1', 'bed2', 'bed3', 'bed4'].map(id => ({
                  id, label: wide || id === 'studio' ? t('modal_' + id) : t('compact_bed', { count: Number(id.slice(-1)) }),
                }))} />
            </label>
            <label className="filter-select budget" data-active={!!budget}>
              <Wallet size={18} />
              <NativeSelect label={rentLimit + ' · ' + t('modal_' + size)} value={budget} onChange={setBudget}
                options={[{ id: '', label: rentLimit }, ...[40000, 55000, 70000, 90000, 110000, 130000, 175000, 225000, 300000].map(price => ({
                  id: String(price), label: '≤ ' + price.toLocaleString(i18n.language) + (wide ? ' AED' : ''),
                }))]} />
            </label>
            <button aria-label={petLabel + ' ≥ 4/5'} title={t('map_pet_friendly')} className="pets" aria-pressed={pets} onClick={() => setPets(!pets)}>
              {pets ? <Check size={18}/> : <PawPrint size={18}/>} {petLabel}
            </button>
          </div>
          <div id="district-results" className="explorer" data-map={showMap} onMouseLeave={() => setHoveredDistrict(null)}>
            <div className="directory">
              <div className="result-heading">
                <span role="status">{t('verified', { count: displayed.length })}</span>
                {filtersActive && <button className="reset" onClick={reset} title={t('reset')} aria-label={t('reset')}>
                  <FunnelX size={18} /><span>{t('reset')}</span>
                </button>}
                <button className="sort" aria-label={t('est_year') + ' · ' + t('sort_rent')} aria-pressed={byRent}
                  onClick={() => { setByRent(!byRent); if (!wide) setShowMap(false); }}>
                  <ArrowDownWideNarrow size={15}/> {t('est_year')}
                </button>
              </div>
              <div className="district-list">
                {displayed.length === 0 && <p id="no-districts">{t('no_properties')}</p>}
                {displayed.map(dist => (
                  <a key={dist.id} href={`#district/${dist.id}`} id={`district-card-${dist.id}`}
                    className={hoveredDistrict?.id === dist.id ? 'highlight' : ''}
                    onMouseEnter={() => setHoveredDistrict(dist)}
                    onFocus={() => setHoveredDistrict(dist)} onBlur={() => setHoveredDistrict(null)}>
                    <DistrictArt id={dist.id} />
                    <div className="district-title">
                      <h2>{dist.name}</h2>
                      <span lang="ar" dir="rtl">{dist.arabicName}</span>
                    </div>
                    <div className="rent">
                      {dist.avgRent[size] > 0
                        ? <div>{dist.avgRent[size].toLocaleString(i18n.language)} <small>AED</small></div>
                        : <small className="no-estimate">{t('no_estimate')}</small>}
                      <ChevronRight size={17}/>
                    </div>
                  </a>
                ))}
              </div>
            </div>
            <div className="map-view">
              {(wide || showMap) && <MapPanel districts={filteredDistricts} size={size} activeDistrict={hoveredDistrict}
                onHoverDistrict={setHoveredDistrict} onSelectDistrict={openDistrict} />}
              {!displayed.length && <p className="empty-map">{t('no_properties')}</p>}
            </div>
          </div>
        </section>
        </>}
        {page !== 'areas' && page !== 'guides' && <Marketplace category={page} districts={translatedData} />}
        {(page === 'areas' || page === 'guides') && <section id="guides">
          {page === 'guides' ? <Cover name="guides">
            <h1>{t('app_essential_guides')}</h1>
            <p>{t('guide_intro')}</p>
          </Cover> : <h2>{t('app_essential_guides')}</h2>}
          <MovingChecklist />
          <div className="articles">
            {translatedGuidesData.map(guide => (
              <a key={guide.id} href={`#guide/${guide.id}`}>
                <Photo name={guide.id} lazy />
                <div>
                  <GuideTitle>{guide.title}</GuideTitle>
                  <p>{wide ? guide.shortDescription : t('guide_preview.' + guide.id, guide.shortDescription)}</p>
                </div>
                <ChevronRight size={18} />
              </a>
            ))}
          </div>
        </section>}
      </main>
      <footer>
        <div className="wrap">
          <div className="footer-brand"><Skyline /><p>{t('app_copyright')}</p></div>
          <div className="footer-links">
            {([['accessibility','app_accessibility'], ['privacy','app_privacy'], ['tax','app_tax_guidelines'],
               ['land','app_land_register'], ['corporate','app_corp_licensing'], ['contact','app_contact']] as const)
              .map(([id, label]) => <button key={id} onClick={() => setActiveFooterModal(id)}>
                {t(label)} <ChevronRight size={17} />
              </button>)}
          </div>
        </div>
      </footer>
      {selectedDistrict && <DistrictModal key={selectedDistrict.id} district={selectedDistrict} size={size} onClose={closeDetails} />}
      {selectedGuide && <GuideModal key={selectedGuide.id} guide={selectedGuide} onClose={closeDetails} />}
      {activeFooterModal && <FooterModal type={activeFooterModal} onClose={() => setActiveFooterModal(null)} />}
    </div>
  );
}
