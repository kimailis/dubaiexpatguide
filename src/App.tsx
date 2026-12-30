import SearchField from './components/SearchField';
import MovingChecklist from './components/MovingChecklist';
import Marketplace from './components/Marketplace';
import Skyline from './components/Skyline';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { districts, languages, switchLanguage } from './i18n';
import type { District } from './types';
import type { GuideArticle } from './guideData';
import type { FooterModalType } from './components/FooterModal';
import {
  Sun, Moon, ArrowDownWideNarrow, Wallet, Check, Map as MapIcon, List, BookOpen, ChevronDown, PawPrint,
  ChevronRight,
  MapPinned,
  Briefcase,
  Scale,
  HeartPulse,
  GraduationCap,
  Car,
  Home,
  Lightbulb,
  ShoppingBag,
  Globe2
} from 'lucide-react';
const DistrictMap = React.lazy(() => import('./components/DistrictMap'));
const DistrictModal = React.lazy(() => import('./components/DistrictModal'));
const GuideModal = React.lazy(() => import('./components/GuideModal'));
const FooterModal = React.lazy(() => import('./components/FooterModal'));

const iconMap: Record<string, React.ReactNode> = {
  Briefcase: <Briefcase className="w-5 h-5 text-accent" />,
  HeartPulse: <HeartPulse className="w-5 h-5 text-accent" />,
  GraduationCap: <GraduationCap className="w-5 h-5 text-accent" />,
  Car: <Car className="w-5 h-5 text-accent" />,
  Home: <Home className="w-5 h-5 text-accent" />,
  Scale: <Scale className="w-5 h-5 text-accent" />,
  Lightbulb: <Lightbulb className="w-5 h-5 text-accent" />,
  ShoppingBag: <ShoppingBag className="w-5 h-5 text-accent" />,
};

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
      if (budget && d.avgRent[size] > Number(budget)) return false;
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
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0e1c23' : '#faf8f2');
  }, [dark]);
  const toggleTheme = () => {
    setDark(!dark);
    try { localStorage.setItem('theme', dark ? 'light' : 'dark'); } catch { /* Session only. */ }
  };
  const [byRent, setByRent] = useState(false);
  const displayed = byRent ? [...filteredDistricts].sort((a, b) => a.avgRent[size] - b.avgRent[size]) : filteredDistricts;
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
            <span>Dubai <em>Expat Guide</em></span>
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
      {languageError && <p role="alert">{t('load_error')}</p>}
      <main id="main" tabIndex={-1} className="wrap" ref={main}>
        {page === 'areas' && <>
        <section className="intro">
          <div>
            <h1>{t('headline').split(/(Dubai|Dubaï|Дубае)/).map((part, i) =>
              i % 2 ? <em key={i}>{part}</em> : part)}</h1>
            <p>{t('intro')}</p>
          </div>
          <Skyline />
        </section>
        <section aria-label={t('directory')}>
          <div className="filters">
            <SearchField label={t('search')} inputRef={search} value={searchQuery} onChange={setSearchQuery} />
            <label className="filter-select rooms">
              <Home size={18} />
              <select aria-label={t('rooms')} value={size} onChange={event => setSize(event.target.value as typeof size)}>
                {['studio', 'bed1', 'bed2', 'bed3', 'bed4'].map(id =>
                  <option key={id} value={id}>{t('modal_' + id)}</option>
                )}
              </select>
            </label>
            <label className="filter-select budget">
              <Wallet size={18} />
              <select aria-label={t('any') + ' · ' + t('modal_' + size)} value={budget} onChange={e => setBudget(e.target.value)}>
                <option value="">{t('any')}</option>
                {[40000, 55000, 70000, 90000, 110000, 130000, 175000, 225000, 300000].map(price =>
                  <option key={price} value={price}>≤ {price.toLocaleString(i18n.language)} AED</option>)}
              </select>
            </label>
            <button aria-label={t('map_pet_friendly') + ' ≥ 4/5'} className="pets" aria-pressed={pets} onClick={() => setPets(!pets)}>
              {pets ? <Check size={18}/> : <PawPrint size={18}/>} {t('map_pet_friendly')}
            </button>
            <button aria-label={t(showMap ? 'list' : 'map_view')} className="switch-view" onClick={() => setShowMap(!showMap)}>
              {showMap ? <List size={18}/> : <MapIcon size={18}/>} <span>{t(showMap ? 'list' : 'map_view')}</span>
            </button>
          </div>
          <div className="explorer" data-map={showMap} onMouseLeave={() => setHoveredDistrict(null)}>
            <div className="directory">
              <div className="result-heading">
                <span role="status">{t('verified', { count: displayed.length })}</span>
                {filtersActive && <button className="reset" onClick={reset}>{t('reset')}</button>}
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
                    <div>
                      <h2>{dist.name}</h2>
                      <span lang="ar" dir="rtl">{dist.arabicName}</span>
                    </div>
                    <div className="rent">
                      <div>{dist.avgRent[size].toLocaleString(i18n.language)} <small>AED</small></div>
                      <ChevronRight size={17}/>
                    </div>
                  </a>
                ))}
              </div>
            </div>
            <div className="map-view">
              <React.Suspense fallback={<p role="status">{t('loading')}</p>}>
                {(wide || showMap) && <DistrictMap districts={filteredDistricts} size={size} activeDistrict={hoveredDistrict}
                  onHoverDistrict={setHoveredDistrict} onSelectDistrict={openDistrict} />}
              </React.Suspense>
              {!displayed.length && <p className="empty-map">{t('no_properties')}</p>}
            </div>
          </div>
        </section>
        </>}
        {page !== 'areas' && page !== 'guides' && <Marketplace key={page} category={page} districts={translatedData} />}
        {(page === 'areas' || page === 'guides') && <section id="guides">
          {page === 'guides' ? <h1>{t('app_essential_guides')}</h1> : <h2>{t('app_essential_guides')}</h2>}
          <MovingChecklist />
          <div className="articles">
            {translatedGuidesData.map(guide => (
              <a key={guide.id} href={`#guide/${guide.id}`}>
                <span>{iconMap[guide.icon] || <Lightbulb size={20} />}</span>
                <ChevronRight size={18} />
                <GuideTitle>{guide.title}</GuideTitle>
                <p>{guide.shortDescription}</p>
              </a>
            ))}
          </div>
        </section>}
      </main>
      <footer>
        <div className="wrap">
          <p>{t('app_copyright')}</p>
          {([['accessibility','app_accessibility'], ['privacy','app_privacy'], ['tax','app_tax_guidelines'],
             ['land','app_land_register'], ['corporate','app_corp_licensing'], ['contact','app_contact']] as const)
            .map(([id, label]) => <button key={id} onClick={() => setActiveFooterModal(id)}>{t(label)}</button>)}
        </div>
      </footer>
      <React.Suspense fallback={<p role="status" className="fixed top-1/2 left-1/2 bg-surface p-4 z-50">{t('loading')}</p>}>
        {selectedDistrict && (
          <DistrictModal
            key={selectedDistrict.id} district={selectedDistrict} size={size}
            onClose={closeDetails}
          />
        )}
        {selectedGuide && (
          <GuideModal
            key={selectedGuide.id} guide={selectedGuide}
            onClose={closeDetails}
          />
        )}
        {activeFooterModal && (
          <FooterModal
            type={activeFooterModal}
            onClose={() => setActiveFooterModal(null)}
          />
        )}
      </React.Suspense>

    </div>
  );
}
