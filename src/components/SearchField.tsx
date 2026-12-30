import { Search, X } from 'lucide-react';
import { useRef, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';

export default function SearchField({ value, label, onChange, inputRef }: {
  value: string; label: string; onChange: (value: string) => void; inputRef?: RefObject<HTMLInputElement>;
}) {
  const { t } = useTranslation();
  const ownRef = useRef<HTMLInputElement>(null);
  const ref = inputRef ?? ownRef;
  return (
    <div className="search">
      <Search size={20} />
      <input ref={ref} aria-label={label} placeholder={label} type="search" value={value}
        onChange={event => onChange(event.target.value)} />
      {value && <button type="button" aria-label={t('clear_search')} onClick={() => {
        onChange('');
        ref.current?.focus();
      }}><X size={18} /></button>}
    </div>
  );
}
