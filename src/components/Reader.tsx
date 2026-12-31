import { useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown, List } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Modal from './Modal';
import NativeSelect from './NativeSelect';
import { Photo } from './Cover';

export default function Reader({ title, subtitle, photo, arabic, tabs, active, change, closeId, onClose, children }: {
  title: string; subtitle: string; photo?: string; arabic?: string; active: string; closeId: string; onClose: () => void;
  tabs: { id: string; label: string; icon: ReactNode }[]; change: (id: string) => void; children: ReactNode;
}) {
  const { t } = useTranslation();
  const panel = useRef<HTMLDivElement>(null);
  const index = tabs.findIndex(tab => tab.id === active);
  const jump = (id: string) => {
    change(id);
    requestAnimationFrame(() => panel.current?.focus({ preventScroll: true }));
  };
  return (
    <Modal label={title} onClose={onClose} closeId={closeId}>
      <nav aria-label={t('topics')} className="topics">
        <p>{t('topics')} <span>{index + 1} / {tabs.length}</span></p>
        <label>
          <List size={20} />
          <NativeSelect label={t('topics')} value={active} options={tabs} onChange={change} />
          <span className="topic-index" aria-hidden="true">{index + 1} / {tabs.length}</span>
          <ChevronDown size={18} />
        </label>
        {tabs.map(tab =>
          <button key={tab.id} id={'tab-btn-' + tab.id} aria-pressed={active === tab.id} onClick={() => change(tab.id)}>
            {tab.icon}<span>{tab.label}</span>
          </button>)}
      </nav>
      <div key={active} ref={panel} tabIndex={0} role="region" aria-label={tabs[index]?.label} className="reading">
        <header className={subtitle || arabic ? 'reader-cover' : 'reader-cover compact'}>
          <Photo name={photo ?? 'districts'} />
          <div>
            <h1>{title}</h1>
            {arabic && <span lang="ar" dir="rtl">{arabic}</span>}
            {subtitle && <p>{subtitle}</p>}
          </div>
        </header>
        {children}
        <div className="page-turn">
          {index > 0 && <button onClick={() => jump(tabs[index - 1].id)}>
            <ChevronLeft size={18} /> {tabs[index - 1].label}
          </button>}
          {index < tabs.length - 1 && <button className="forward" onClick={() => jump(tabs[index + 1].id)}>
            {tabs[index + 1].label} <ChevronRight size={18} />
          </button>}
        </div>
      </div>
    </Modal>
  );
}
