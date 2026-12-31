import { useState } from 'react';
import { ArrowUpRight, ChevronDown, ListChecks } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const resources = {
  work: ['UAE · Jobs', 'https://u.ae/en/information-and-services/jobs'],
  visa: ['UAE · Visa & Emirates ID', 'https://u.ae/en/information-and-services/visa-and-emirates-id'],
  broker: ['Dubai Land Department · Brokers', 'https://dubailand.gov.ae/en/eservices/licensed-real-estate-brokers/licensed-real-estate-brokers-list'],
  lease: ['Ejari', 'https://dubailand.gov.ae/en/eservices/register-renew-tenancy-contract/'],
  power: ['DEWA · Move-in', 'https://www.dewa.gov.ae/en/consumer/supply-management/activation-of-electricity-water-move-in'],
  car: ['RTA · Driver & Car Owner', 'https://www.rta.ae/wps/portal/rta/ae/driver-and-carowner'],
} as const;

export function ResourceLink({ id }: { id: keyof typeof resources }) {
  const [label, href] = resources[id];
  return <a className="reference" href={href} lang="en" target="_blank" rel="noopener noreferrer">
    {label} <ArrowUpRight size={16} />
  </a>;
}

export default function MovingChecklist() {
  const { t } = useTranslation();
  const steps = Object.keys(resources) as Array<keyof typeof resources>;
  const [done, setDone] = useState<string[]>(() => {
    try {
      const ids = JSON.parse(localStorage.getItem('movingSteps') || '[]');
      if (Array.isArray(ids)) return steps.filter(id => ids.includes(id));
    } catch { /* Private browsing can restrict storage. */ }
    return [];
  });
  function toggle(id: string) {
    const next = done.includes(id) ? done.filter(value => value !== id) : [...done, id];
    setDone(next);
    try { localStorage.setItem('movingSteps', JSON.stringify(next)); } catch { /* Session only. */ }
  }
  return (
    <details className="checklist">
      <summary>
        <ListChecks size={22} /> <span>{t('move_list')}</span>
        <progress aria-hidden="true" max={steps.length} value={done.length} />
        <span aria-live="polite">{done.length} / {steps.length}</span> <ChevronDown size={18} />
      </summary>
      <ul>{steps.map(id =>
        <li key={id}>
          <label><input type="checkbox" checked={done.includes(id)} onChange={() => toggle(id)} />
            <span>{t('step_' + id)}</span>
          </label>
          <ResourceLink id={id} />
        </li>
      )}</ul>
    </details>
  );
}
