import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, Briefcase, Car, ChevronDown, Home, Info, MapPin, PawPrint, Scale, Users } from 'lucide-react';
import type { Company, District, AverageRent } from '../types';
import { fallbackCars, sanitizeDistrictData } from '../realLinks';
import { ListingFeed, useListings } from './ListingFeed';
import Reader from './Reader';
import RentPlanner from './RentPlanner';
import { ResourceLink } from './MovingChecklist';

function Employers({ companies }: { companies: Company[] }) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(companies[0]?.name);
  return (
    <section className="companies">
      <h2>{t('modal_prim_careers')}</h2>
      {companies.map(company => {
        const open = selected === company.name;
        return (
          <div className="employer" key={company.name}>
            <button aria-expanded={open} onClick={() => setSelected(open ? null : company.name)}>
              {company.name}<ChevronDown size={18} />
            </button>
            {open && <div>
              <h3>{company.industry}</h3>
              <p>{company.description}</p>
              {company.openPositions.length ? <>
                <a id={'career-btn-' + company.name.replace(/\s+/g, '-')} className="reference"
                  aria-label={t('modal_ent_portal') + ' · ' + company.name}
                  href={company.openPositions[0].careerUrl} target="_blank" rel="noopener noreferrer">
                  {t('modal_ent_portal')} <ArrowUpRight size={17} />
                </a>
                {company.openPositions.map((job, i) =>
                  <a key={i} href={job.careerUrl} className="example" target="_blank" rel="noopener noreferrer">
                    <span><strong>{job.title}</strong>{job.department} · {job.experience}
                      <small>{t('modal_annual_yield')} · {job.salaryRange}</small>
                    </span>
                    <ArrowUpRight size={18} />
                  </a>)}
              </> : <p>{t('modal_no_roles')}</p>}
            </div>}
          </div>
        );
      })}
    </section>
  );
}

export default function DistrictModal({ district, size, onClose }: {
  district: District; size: keyof AverageRent; onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [active, setActive] = useState('overview');
  const [examples] = useState(() => {
    const data = sanitizeDistrictData(district.id, district);
    if (!data.cars.length) data.cars = fallbackCars(district.id);
    return data;
  });
  const { listings, state, reload } = useListings('/api/districts/' + district.id + '/data');
  const kind = active === 'companies' ? 'job' : active === 'apartments' ? 'apartment' : active === 'cars' ? 'car' : null;
  const matches = listings.filter(row => row.kind === kind && (!row.district || row.district === district.id));
  const price = (value: number) => value.toLocaleString(i18n.language) + ' AED';
  const pet = district.petSituation;
  const tabs = [
    { id: 'overview', label: t('modal_district_overview'), icon: <Info /> },
    { id: 'apartments', label: t('modal_apt_rents'), icon: <Home /> },
    { id: 'companies', label: t('work'), icon: <Briefcase /> },
    { id: 'cars', label: t('modal_cars'), icon: <Car /> },
    { id: 'pets', label: t('modal_pet_reg'), icon: <PawPrint /> },
    { id: 'demographics', label: t('modal_demographics'), icon: <Users /> },
    { id: 'tax', label: t('modal_tax_code'), icon: <Scale /> },
  ];

  return (
    <Reader title={district.name} subtitle={active === 'overview' ? district.tagline : ''}
      arabic={active === 'overview' ? district.arabicName : undefined}
      active={active} tabs={tabs} change={setActive} onClose={onClose} closeId="close-modal-btn">
      {kind && <>
        {state === 'loading' && <p className="pending" role="status">{t('loading')}</p>}
        {state === 'offline' && <p className="notice" role="status">{t('offline')}
          <button className="reset" onClick={reload}>{t('retry')}</button>
        </p>}
        {state === 'ready' && !matches.length && <p className="notice">{t('no_offers')}</p>}
        <ListingFeed rows={matches}
          title={kind === 'job' ? t('dubai_jobs') : kind === 'car' ? t('dealer_cars') : t('source_offers')} />
      </>}
      {kind && <p className="advisory">{t('examples')}</p>}
      {active === 'overview' && <>
        <p>{district.description}</p>
        <div className="quick-links">
          {tabs.slice(1, 4).map(tab => <button key={tab.id} onClick={() => {
            setActive(tab.id);
            requestAnimationFrame(() => document.querySelector<HTMLElement>('dialog .reading')?.focus({ preventScroll: true }));
          }}>
            {tab.icon} {t(tab.id === 'companies' ? 'nav_jobs' : tab.id === 'apartments' ? 'nav_rentals' : 'nav_cars')}
          </button>)}
        </div>
        <RentPlanner estimate={district.avgRent[size]} />
        <h2>{t('modal_sights')}</h2>
        <ul className="places">{district.majorAttractions.map(place =>
          <li key={place}><MapPin size={17} /> {place}</li>)}</ul>
      </>}
      {active === 'companies' && <Employers companies={examples.companies} />}
      {active === 'apartments' && <>
        <h2>{t('modal_annual_avg')}</h2>
        <dl className="rents">
          {Object.entries(district.avgRent).map(([room, value]) =>
            <div key={room}><dt>{t('modal_' + room)}</dt><dd>{value > 0 ? price(value) : t('no_estimate')}</dd></div>)}
        </dl>
        <ResourceLink id="broker" />
        <h2>{t('modal_curated_live')}</h2>
        {examples.apartments.map(apt =>
          <a key={apt.id} className="example priced" href={apt.link} target="_blank" rel="noopener noreferrer">
            <span><strong>{apt.title}</strong>{apt.locationDetails}
              <small className="home-specs">{apt.sizeSqFt.toLocaleString(i18n.language)} ft² · {t('modal_baths', { count: apt.bathrooms })}</small>
              {!!apt.amenities.length && <small>{apt.amenities.join(', ')}</small>}
            </span>
            <b>{price(apt.priceAED)} {t('modal_yr')}</b>
            <span className="browse">{t('modal_browse')} <ArrowUpRight size={17} /></span>
          </a>)}
      </>}
      {active === 'cars' && <>
        <h2>{t('modal_curated_cars')}</h2>
        {examples.cars.map(car =>
          <a className="example priced" key={car.id} href={car.link} target="_blank" rel="noopener noreferrer">
            <span><strong>{car.title}</strong>
              {!car.title.includes(String(car.year)) && car.year + ' · '}
              {car.mileageKm.toLocaleString(i18n.language)} km · {car.location}
            </span>
            <b>{price(car.priceAED)}</b>
            <span className="browse">{t('modal_browse')} <ArrowUpRight size={17} /></span>
          </a>)}
        <ResourceLink id="car" />
      </>}
      {active === 'pets' && <>
        <h2>{t('modal_pet_friend')} · {pet.friendlyRating}/5</h2>
        <p>{pet.details}</p>
        <h2>{t('modal_unleashed')}</h2>
        <ul>{pet.bestParks.map((park, i) => <li key={i}>{park}</li>)}</ul>
        <h2>{t('modal_pet_reg')}</h2>
        <ul>{pet.rules.map((rule, i) => <li key={i}>{rule}</li>)}</ul>
      </>}
      {active === 'demographics' && <>
        <h2>{t('modal_socio_eco')}</h2>
        <p>{district.demographics.description}</p>
        <h2>{t('modal_est_pop')}</h2>
        <dl className="rents">{district.demographics.stats.map(({ groupName, percentage }, i) =>
          <div key={i}><dt>{groupName}</dt><dd>{percentage}%</dd></div>)}</dl>
      </>}
      {active === 'tax' && <>
        <p>{t('tax_note')}</p>
        <div className="authorities">
          <a className="reference" lang="en" href="https://tax.gov.ae/" target="_blank" rel="noreferrer">UAE Federal Tax Authority <ArrowUpRight size={17} /></a>
          <a className="reference" lang="en" href="https://u.ae/" target="_blank" rel="noreferrer">UAE Government Portal <ArrowUpRight size={17} /></a>
          <a className="reference" lang="en" href="https://dubailand.gov.ae/en/" target="_blank" rel="noreferrer">Dubai Land Department <ArrowUpRight size={17} /></a>
        </div>
      </>}
      {!kind && <p className="advisory">{t('modal_sourced')}</p>}
    </Reader>
  );
}
