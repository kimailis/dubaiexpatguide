import { isCurrent, isListing, type Listing } from '../listings';
import Modal from './Modal';
import React, { useEffect, useRef, useState } from 'react';
import type { District, Company } from '../types';
import { fallbackCars, sanitizeDistrictData } from '../realLinks';

import {
  X,
  Briefcase,
  Home,
  Scale,
  Dog,
  ExternalLink,
  MapPin,
  Building,
  Info,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  Users,
  Car as CarIcon,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';

interface DistrictModalProps {
  district: District;
  onClose: () => void;
}

type TabType = 'overview' | 'companies' | 'apartments' | 'cars' | 'tax' | 'pets' | 'demographics';

export default function DistrictModal({ district, onClose }: DistrictModalProps) {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [examples] = useState(() => {
    const data = sanitizeDistrictData(district.id, district);
    if (!data.cars.length) data.cars = fallbackCars(district.id);
    return data;
  });
  const [listings, setListings] = useState<Listing[]>([]);
  const [visibleCount, setVisibleCount] = useState(10);
  const feed = useRef<HTMLElement>(null);
  function selectTab(tab: TabType) {
    setActiveTab(tab);
    setVisibleCount(10);
  }
  function showMore() {
    setVisibleCount(count => count + 10);
    requestAnimationFrame(() => feed.current?.querySelectorAll('a')[visibleCount]?.focus());
  }
  const { companies: dynamicCompanies, apartments: dynamicApartments, cars: dynamicCars } = examples;
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(dynamicCompanies[0] ?? null);

  useEffect(() => {
    let controller: AbortController | undefined;
    async function load() {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      const timeout = setTimeout(() => request.abort(), 5000);
      try {
        const response = await fetch(`/api/districts/${district.id}/data`, { signal: request.signal });
        if (!response.ok) return;
        const { listings } = await response.json();
        if (request.signal.aborted || !Array.isArray(listings)) return;
        setListings(listings.filter(isListing));
      } catch { /* Offline, retain only offers that have not expired. */ }
      finally { clearTimeout(timeout); }
    }
    void load();
    const timer = setInterval(load, 5 * 60_000);
    return () => { controller?.abort(); clearInterval(timer); };
  }, [district.id]);

  // A tab can remain open beyond the provider's deadline or the cache lifetime.
  useEffect(() => {
    if (!listings.length) return;
    const expire = () => setListings(rows => rows.filter(row => isCurrent(row)));
    const timer = setInterval(expire, 60000);
    window.addEventListener('focus', expire);
    return () => { clearInterval(timer); window.removeEventListener('focus', expire); };
  }, [listings.length]);

  const kind = activeTab === 'companies' ? 'job' : activeTab === 'apartments' ? 'apartment' :
    activeTab === 'cars' ? 'car' : null;
  const matches = listings.filter(row => row.kind === kind && isCurrent(row)
    && (!row.district || row.district === district.id));
  const formatDate = (value: number) => new Date(value).toLocaleDateString(i18n.language, {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dubai',
  });

  const toUSD = (aedVal: number) => {
    return Math.round(aedVal / 3.67).toLocaleString('en-US', {
      maximumFractionDigits: 0,
    });
  };

  // Final safety net: if a listing image fails to load, swap in a stable
  // placeholder so the card never renders a broken image.
  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>, seed: string) => {
    const img = e.currentTarget;
    if (img.dataset.fallbackApplied) return;
    img.dataset.fallbackApplied = '1';
    img.src = `https://picsum.photos/seed/${encodeURIComponent(seed)}/600/400`;
  };

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    {
      id: 'overview',
      label: t('modal_district_overview', 'District Overview'),
      icon: <Info className="w-4 h-4" />,
    },
    {
      id: 'tax',
      label: t('modal_tax_code', 'Tax & Legal Codes'),
      icon: <Scale className="w-4 h-4" />,
    },
    {
      id: 'companies',
      label: t('work'),
      icon: <Briefcase className="w-4 h-4" />,
    },
    {
      id: 'apartments',
      label: t('modal_apt_rents', 'Apartments & Rents'),
      icon: <Home className="w-4 h-4" />,
    },
    {
      id: 'cars',
      label: t('modal_cars', 'Car Listings'),
      icon: <CarIcon className="w-4 h-4" />,
    },
    {
      id: 'pets',
      label: t('modal_pet_reg', 'Pet Regulations'),
      icon: <Dog className="w-4 h-4" />,
    },
    {
      id: 'demographics',
      label: t('modal_demographics', 'Demographics'),
      icon: <Users className="w-4 h-4" />,
    },
  ];

  return (
    <Modal label={district.name} onClose={onClose}>
      <div
        className="fixed inset-0 bg-[#24211D]/60 backdrop-blur-md transition-opacity cursor-pointer animate-fade-in"
        onClick={onClose}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="relative bg-surface border border-rule rounded-2xl shadow-2xl w-full max-w-6xl h-[88vh] md:h-[82vh] overflow-hidden z-10 text-ink"
      >
        <button
          onClick={onClose}
          id="close-modal-btn"
          className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-surface/80 backdrop-blur-md hover:bg-paper/90 border border-rule text-muted hover:text-ink flex items-center justify-center transition-all cursor-pointer"
          aria-label={t('close')}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-full h-full flex flex-col md:flex-row overflow-hidden">
        <div className="w-full md:w-64 md:overflow-y-auto bg-paper p-2.5 md:p-5 flex flex-col justify-between shrink-0">
          <div>
            <select className="md:hidden h-11 w-[calc(100%-3rem)] bg-surface border border-rule rounded-lg px-3"
              aria-label={t('topics')} value={activeTab}
              onChange={e => selectTab(e.target.value as typeof activeTab)}>
              {tabs.map(tab => <option key={tab.id} value={tab.id}>{tab.label}</option>)}
            </select>
            <p className="hidden md:block text-muted uppercase tracking-wider font-semibold text-xs mb-4">
              {t('topics')}
            </p>
            {/* Tab items list */}
            <div className="hidden md:block md:space-y-1">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`tab-btn-${tab.id}`}
                    aria-pressed={isActive}
                    onClick={() => selectTab(tab.id)}
                    className={`shrink-0 whitespace-nowrap md:whitespace-normal md:w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all text-left cursor-pointer ${
                      isActive
                        ? 'bg-wash text-ink font-bold'
                        : 'text-muted hover:text-ink hover:bg-wash'
                    }`}
                  >
                    <span className={isActive ? 'text-accent' : 'text-muted'}>{tab.icon}</span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

        </div>

        <div key={activeTab} tabIndex={0} role="region"
          aria-label={tabs.find(tab => tab.id === activeTab)?.label}
          className="min-w-0 flex-grow p-4 sm:p-7 md:p-8 overflow-y-auto flex flex-col justify-between">
          <div className="mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-5">
              <div>

                <h1 className="pr-7 flex-wrap font-serif text-2xl sm:text-3.5xl font-extrabold text-ink tracking-tight leading-tight flex items-center gap-2">
                  {district.name}
                  <span lang="ar" dir="rtl" className="text-lg font-normal text-muted italic font-serif">
                    ({district.arabicName})
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-muted mt-0.5">
                  {district.tagline}
                </p>
              </div>

            </div>
            {matches.length > 0 && (
              <section className="feed" ref={feed}>
                <h2>{kind === 'job' ? t('dubai_jobs') : kind === 'car' ? t('dealer_cars') : t('source_offers')}</h2>
                {matches.slice(0, visibleCount).map(item => (
                  <a key={item.url} href={item.url} target="_blank" rel="noreferrer">
                    <span>
                      <strong lang="en">{item.title}</strong>
                      <small>
                        {item.source}
                        {item.vatIncluded !== undefined && <> · {t(item.vatIncluded ? 'vat_included' : 'vat_extra')}</>}
                        {item.updatedAt && <> · {t('updated')} {formatDate(item.updatedAt)}</>}
                        {' · '}{t('checked')} {formatDate(item.checkedAt)}
                      </small>
                    </span>
                    {item.priceAED && <b>{item.priceAED.toLocaleString(i18n.language)} AED {kind === 'apartment' && t('modal_yr')}</b>}
                    <ExternalLink size={16} />
                  </a>
                ))}
                {matches.length > visibleCount && (
                  <button type="button" className="more-listings" onClick={showMore}>
                    {t('show_more')} ({visibleCount} / {matches.length})
                  </button>
                )}
              </section>
            )}
            <p className="advisory">{kind ? t('examples') : t('modal_sourced')}</p>

            {/* ACTIVE TAB MAIN CONTENT CONTROLLER */}
            <AnimatePresence mode="wait">
              {/* TAB 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-5"
                >
                  <p className="text-base leading-relaxed">{district.description}</p>
                  <h2 className="font-serif text-2xl font-semibold">{t('modal_sights')}</h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {district.majorAttractions.map(place => (
                      <li key={place} className="flex items-center gap-2 text-sm">
                        <MapPin size={16} className="text-accent" /> {place}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}

              {/* TAB 2: TAX & LEGISLATION */}
              {activeTab === 'tax' && (
                <motion.div
                  key="tax"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-5"
                >
                  <p>{t('tax_note')}</p>
                  <div className="feed">
                    <a lang="en" href="https://tax.gov.ae/" target="_blank" rel="noreferrer">UAE Federal Tax Authority <ExternalLink size={16} /></a>
                    <a lang="en" href="https://u.ae/" target="_blank" rel="noreferrer">UAE Government Portal <ExternalLink size={16} /></a>
                    <a lang="en" href="https://dubailand.gov.ae/" target="_blank" rel="noreferrer">Dubai Land Department <ExternalLink size={16} /></a>
                  </div>
                </motion.div>
              )}

              {/* TAB 3: CORPORATE LANDSCAPE & CAREER SITES */}
              {activeTab === 'companies' && (
                <motion.div
                  key="companies"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-4"
                >
                  <div className="space-y-3">
                    <h2>{t('modal_prim_careers')}</h2>
                    {dynamicCompanies.map((comp) => {
                      const isSelected = selectedCompany?.name === comp.name;
                      return (
                        <div key={comp.name} className="border border-rule rounded-xl overflow-hidden bg-surface">
                          <button
                            aria-expanded={isSelected}
                            id={`comp-tab-${comp.name.replace(/\s+/g, '-')}`}
                            onClick={() => setSelectedCompany(isSelected ? null : comp)}
                            className={`w-full px-4 py-3.5 flex justify-between items-center text-left transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-wash'
                                : 'hover:bg-paper'
                            }`}
                          >
                            <span className={`font-semibold text-sm ${isSelected ? 'text-accent' : 'text-ink'}`}>
                              {comp.name}
                            </span>
                            {isSelected ? (
                              <ChevronUp className="w-4 h-4 text-accent" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-muted" />
                            )}
                          </button>

                          <AnimatePresence>
                            {isSelected && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden bg-surface"
                              >
                                <div className="p-4 space-y-4">
                                  <div className="bg-paper p-4.5 rounded-xl border border-rule flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <div>
                                      <div className="flex items-center gap-1.5 mb-1">
                                        <Building className="w-3.5 h-3.5 text-accent" />
                                        <span className="text-[9px] font-mono text-muted uppercase tracking-wider">
                                          {t('company')}
                                        </span>
                                      </div>
                                      <span className="text-[10px] text-accent font-mono uppercase font-bold">
                                        {comp.industry}
                                      </span>
                                      <p className="text-xs text-muted mt-2 leading-relaxed">
                                        {comp.description}
                                      </p>
                                    </div>

                                    {comp.openPositions && comp.openPositions.length > 0 && (
                                      <a
                                        href={comp.openPositions[0].careerUrl}
                                        aria-label={t('modal_ent_portal') + ' · ' + comp.name}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        id={`career-btn-${comp.name.replace(/\s+/g, '-')}`}
                                        className="max-w-full bg-accent hover:bg-accent text-paper font-serif font-bold text-xs px-4 py-2 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                                        referrerPolicy="no-referrer"
                                      >
                                        <span>{t('modal_ent_portal', 'Enterprise Portal')}</span>
                                        <ExternalLink className="w-3.5 h-3.5" />
                                      </a>
                                    )}
                                  </div>

                                  <div className="space-y-2">
                                    <div className="flex justify-between items-center text-[10px] font-mono text-muted tracking-wider uppercase px-1">
                                      <span>{t('modal_prim_careers', 'Primary Careers in DXB sector')}</span>
                                    </div>

                                    {(!comp.openPositions || comp.openPositions.length === 0) ? (
                                      <div className="bg-paper border border-rule p-4 rounded-xl text-center text-[11px] font-mono text-muted italic">
                                        {t('modal_no_roles')}
                                      </div>
                                    ) : (
                                      comp.openPositions.map((post, idx) => (
                                        <div
                                          key={idx}
                                          className="bg-paper hover:bg-wash border border-rule p-3.5 rounded-xl flex flex-col sm:flex-row justify-between sm:items-center gap-3 transition-colors"
                                        >
                                          <div>
                                            <div className="flex items-center gap-1.5">
                                              <span className="w-1.5 h-1.5 rounded-full bg-accent"></span>
                                              <h3 className="text-xs font-bold text-ink">
                                                {post.title}
                                              </h3>
                                            </div>
                                            <div className="flex gap-4 text-[9px] font-mono text-muted mt-1 pl-3">
                                              <span>{t('modal_division', 'Division:')} {post.department}</span>
                                              <span>{t('modal_exp_req', 'Experience required:')} {post.experience}</span>
                                            </div>
                                          </div>

                                          <div className="flex items-center justify-between sm:justify-end gap-3.5 pl-3 sm:pl-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-rule">
                                            <div className="text-right">
                                              <span className="text-[8px] text-muted uppercase block font-mono">{t('modal_annual_yield', 'Annual Salary Yield')}</span>
                                              <span className="text-xs font-bold text-accent font-mono">
                                                {post.salaryRange}
                                              </span>
                                            </div>
                                            <a
                                              href={post.careerUrl}
                                              aria-label={t('modal_browse') + ' ' + post.title}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              id={`apply-btn-comp-${idx}`}
                                              className="p-1.5 rounded bg-surface border border-rule hover:border-accent text-muted hover:text-ink transition-colors cursor-pointer"
                                              referrerPolicy="no-referrer"
                                            >
                                              <ExternalLink className="w-3.5 h-3.5" />
                                            </a>
                                          </div>
                                        </div>
                                      ))
                                    )}
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {/* TAB 4: APARTMENTS & SPECIMEN LISTINGS */}
              {activeTab === 'apartments' && (
                <motion.div
                  key="apartments"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-5"
                >
                  {/* Rent comparative metrics meter */}
                  <div className="bg-paper p-4.5 rounded-xl border border-rule">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-accent font-mono mb-3.5 flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-accent" /> {t('modal_annual_avg', 'Annual Average Rental Estimates Benchmark')}
                    </h2>
                    <div className="space-y-3">
                      {[
                        { k: 'studio', label: t('modal_studio', 'Studio Apartment'), raw: district.avgRent.studio },
                        { k: 'bed1', label: t('modal_bed1', '1 Bedroom Suite'), raw: district.avgRent.bed1 },
                        { k: 'bed2', label: t('modal_bed2', '2 Bedroom Suite'), raw: district.avgRent.bed2 },
                        { k: 'bed3', label: t('modal_bed3', '3 Bedroom Suite'), raw: district.avgRent.bed3 },
                        { k: 'bed4', label: t('modal_bed4', '4 Bedroom Suite'), raw: district.avgRent.bed4 },
                      ].map((item) => {
                        const ratio = `${Math.min(100, (item.raw / 450000) * 100)}%`;
                        return (
                          <div key={item.k} className="space-y-1">
                            <div className="flex justify-between items-center text-xs font-mono">
                              <span className="font-bold text-ink">{item.label}</span>
                              <span className="text-muted">
                                <strong className="text-ink">{item.raw.toLocaleString()} {t('aed', 'AED')}</strong> (~${toUSD(item.raw)}) {t('modal_yr', '/ yr')}
                              </span>
                            </div>
                            <div className="h-2 w-full bg-wash border border-rule rounded-full overflow-hidden">
                              <div
                                className="h-full bg-accent"
                                style={{ width: ratio }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Specimen properties list */}
                  <div>
                    <h2 className="text-[10px] font-mono text-muted tracking-wider uppercase mb-3">
                      {t('modal_curated_live')}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {dynamicApartments.map((apt) => (
                        <div
                          key={apt.id}
                          className="bg-surface border border-rule rounded-xl overflow-hidden flex flex-col justify-between group"
                        >
                          <div className="relative h-32 bg-paper overflow-hidden">
                            <img
                              src={apt.image}
                              alt=""
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              onError={(e) => handleImageError(e, apt.id)}
                            />
                            <div className="absolute top-2 left-2 bg-paper/90 border border-rule px-2 py-0.5 rounded text-[9px] font-mono font-bold text-ink">
                              {apt.bedrooms === 'Studio' ? 'STUDIO' : `${apt.bedrooms} BED`}
                            </div>
                          </div>

                          <div className="p-3.5 flex-grow flex flex-col justify-between gap-3">
                            <div>
                              <h3 className="text-xs font-bold text-ink">
                                {apt.title}
                              </h3>
                              <p className="text-[10px] text-muted mt-1 leading-relaxed">
                                {apt.locationDetails}
                              </p>
                              <div className="flex gap-3 text-[9px] font-mono text-muted mt-2">
                                <span>{t('modal_baths', 'Baths:')} {apt.bathrooms}</span>
                                <span>{t('modal_size', 'Size:')} {apt.sizeSqFt} {t('modal_sqft', 'SqFt')}</span>
                              </div>
                            </div>

                            <div className="border-t border-rule pt-2.5 flex items-center justify-between">
                              <div>
                                <span className="text-[8px] text-muted uppercase block font-mono">{t('modal_annual_rent', 'Annual Rent')}</span>
                                <span className="text-xs font-mono font-bold text-ink">
                                  {apt.priceAED.toLocaleString()} {t('aed', 'AED')} {' '}
                                  <span className="text-muted text-[9px] font-normal block font-sans">
                                    (~${toUSD(apt.priceAED)})
                                  </span>
                                </span>
                              </div>
                              <a
                                href={apt.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={t('modal_browse') + ' ' + apt.title}
                                id={`apt-link-${apt.id}`}
                                className="text-accent hover:text-accent flex items-center gap-1 text-[10px] font-bold font-serif tracking-wide cursor-pointer"
                                referrerPolicy="no-referrer"
                              >
                                <span>{t('modal_browse', 'Browse')}</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB: CARS */}
              {activeTab === 'cars' && (
                <motion.div
                  key="cars"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-4"
                >
                  <h2 className="text-[10px] font-mono text-muted tracking-wider uppercase mb-3">
                    {t('modal_curated_cars')}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {dynamicCars.map((car) => (
                      <div
                        key={car.id}
                        className="bg-surface border border-rule rounded-xl overflow-hidden flex flex-col justify-between group"
                      >
                        <div className="relative h-32 bg-paper overflow-hidden">
                          <img
                            src={car.image}
                            alt=""
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            onError={(e) => handleImageError(e, car.id)}
                          />
                          <div className="absolute top-2 left-2 bg-paper/90 border border-rule px-2 py-0.5 rounded text-[9px] font-mono font-bold text-ink">
                            {car.year}
                          </div>
                        </div>

                        <div className="p-3.5 flex-grow flex flex-col justify-between gap-3">
                          <div>
                            <h3 className="text-xs font-bold text-ink">
                              {car.title}
                            </h3>
                            <p className="text-[10px] text-muted mt-1 leading-relaxed">
                              {car.location}
                            </p>
                            <div className="flex gap-3 text-[9px] font-mono text-muted mt-2">
                              <span>{t('modal_mileage', 'Mileage:')} {car.mileageKm.toLocaleString()} {t('modal_km', 'km')}</span>
                            </div>
                          </div>

                          <div className="border-t border-rule pt-2.5 flex items-center justify-between">
                            <div>
                              <span className="text-[8px] text-muted uppercase block font-mono">{t('modal_price', 'Price')}</span>
                              <span className="text-xs font-mono font-bold text-ink">
                                {car.priceAED.toLocaleString()} {t('aed', 'AED')}
                              </span>
                            </div>
                            <a
                              href={car.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bg-paper hover:bg-wash text-ink p-1.5 rounded-md transition-colors border border-rule"
                              aria-label={t('modal_browse') + ' ' + car.title}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* TAB 5: PET REGULATIONS */}
              {activeTab === 'pets' && (
                <motion.div
                  key="pets"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-5"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* General suitability score */}
                    <div className="space-y-4">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-accent font-mono">
                        {t('modal_pet_friend', 'Pet Friendliness Profile')}
                      </h2>
                      <div className="bg-paper p-5 rounded-xl border border-rule space-y-3.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-ink">{t('modal_suitability', 'Suitability Rating:')}</span>
                          <span className="sr-only">{district.petSituation.friendlyRating} / 5</span>
                          <div aria-hidden="true" className="flex gap-0.5 text-xs">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <span
                                key={i}
                                className="text-accent text-sm"
                              >
                                {i < district.petSituation.friendlyRating ? '★' : '☆'}
                              </span>
                            ))}
                          </div>
                        </div>
                        <p className="text-xs text-muted leading-relaxed">
                          {district.petSituation.details}
                        </p>

                        <hr className="border-rule" />

                        <div>
                          <span className="text-[9px] text-muted uppercase block font-mono mb-2">
                            {t('modal_unleashed', 'Curated Unleashed Dog Parks & Boardwalks')}
                          </span>
                          <div className="space-y-1.5 text-xs text-ink">
                            {district.petSituation.bestParks.map((park, i) => (
                              <div key={i} className="flex items-center gap-1.5">
                                <span className="size-1.5 bg-accent rounded-full inline-block"></span>
                                <span className="font-semibold">{park}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Fines and specific rules lists */}
                    <div className="space-y-4">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-accent font-mono">
                        {t('modal_pet_reg')}
                      </h2>
                      <div className="space-y-2">
                        {district.petSituation.rules.map((rule, idx) => (
                          <div
                            key={idx}
                            className="bg-paper p-3.5 border border-rule rounded-xl flex gap-3 text-xs text-ink leading-relaxed"
                          >
                            <div className="w-5 h-5 rounded-full bg-wash border border-rule text-accent flex items-center justify-center font-serif text-[10px] font-bold shrink-0 mt-0.5">
                              !
                            </div>
                            <span>{rule}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'demographics' && (
                <motion.div
                  key="demographics"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left Column: Overview & Dominant Groups */}
                    <div className="space-y-6">

                      <div className="py-3">
                        <h2 className="text-sm font-bold font-serif text-ink mb-2 flex items-center gap-2">
                          <Users className="w-4 h-4 text-accent" /> {t('modal_socio_eco', 'Socio-Economic Demographics')}
                        </h2>
                        <p className="text-xs text-muted leading-relaxed italic mb-4">
                          "{district.demographics.description}"
                        </p>

                        <div className="text-[10px] text-muted uppercase tracking-widest font-mono font-bold mb-2">
                          {t('modal_dom_social', 'Dominant Social Classes / Nationalities')}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {district.demographics.dominantGroups.map((group, idx) => (
                            <span
                              key={idx}
                              className="bg-surface border border-rule text-ink px-2.5 py-1.5 rounded-lg text-xs font-semibold"
                            >
                              {group}
                            </span>
                          ))}
                        </div>
                      </div>

                    </div>

                    {/* Right Column: Key Statistics List */}
                    <div>
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-accent font-mono mb-4">
                        {t('modal_est_pop', 'Estimated Population Distribution')}
                      </h2>
                      <div className="bg-surface border border-rule rounded-xl p-5 space-y-4">
                        {district.demographics.stats.map((stat, idx) => (
                          <div key={idx} className="relative">
                            <div className="flex justify-between items-center mb-1 drop-shadow-sm">
                              <span className="text-xs font-bold text-ink">{stat.groupName}</span>
                              <span className="text-xs font-mono font-bold text-accent">{stat.percentage}%</span>
                            </div>
                            <div className="w-full bg-wash/50 h-2 rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${stat.percentage}%` }}
                                transition={{ duration: 0.8, ease: "easeOut", delay: idx * 0.1 }}
                                className="h-full bg-accent"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="border-t border-rule pt-3 mt-4 text-[9px] text-muted text-center leading-relaxed font-mono uppercase tracking-wider">
            {t('app_copyright')}
          </div>
        </div>

        </div>
      </motion.div>
    </Modal>
  );
}
