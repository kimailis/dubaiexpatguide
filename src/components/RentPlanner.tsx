import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calculator } from 'lucide-react';

export default function RentPlanner({ estimate }: { estimate: number }) {
  const { t, i18n } = useTranslation();
  const [rent, setRent] = useState(estimate > 0 ? String(estimate) : '');
  const [extras, setExtras] = useState('0');
  const [payments, setPayments] = useState(4);
  const valid = (value: string) => /^\d{1,9}$/.test(value);
  const ready = valid(rent) && Number(rent) > 0 && valid(extras);
  const amount = (value: number) => value.toLocaleString(i18n.language, { maximumFractionDigits: 2 }) + ' AED';
  return (
    <section className="planner">
      <h2><Calculator size={20} />{t('rent_plan')}</h2>
      <p>{t(estimate > 0 ? 'plan_help' : 'plan_quote')}</p>
      <div className="money-fields">
        <label>{t('modal_annual_rent')} (AED)
          <input type="text" inputMode="numeric" maxLength={9} value={rent} aria-invalid={!!rent && (!valid(rent) || !Number(rent))}
            onChange={event => setRent(event.target.value)} />
        </label>
        <label>{t('extras')} (AED)
          <input type="text" inputMode="numeric" maxLength={9} value={extras} aria-invalid={!valid(extras)}
            onChange={event => setExtras(event.target.value)} />
        </label>
      </div>
      <fieldset>
        <legend>{t('payments')}</legend>
        <div className="segments">
          {[1, 2, 4, 12].map(n => <label key={n}>
            <input type="radio" value={n} checked={payments === n} name="payments" onChange={() => setPayments(n)} />
            <span>{n}</span>
          </label>)}
        </div>
      </fieldset>
      <output aria-live="polite">
        {ready ? <>
          <span>{t('monthly')}<strong>{amount(Number(rent) / 12)}</strong></span>
          <span>{t('upfront')}<strong>{amount(Number(rent) / payments + Number(extras))}</strong></span>
        </> : !rent && valid(extras) ? null : t('invalid_plan')}
      </output>
    </section>
  );
}
