import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function Modal({ label, onClose, children, closeId }: {
  label: string; onClose: () => void; children: ReactNode; closeId?: string;
}) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);
  return (
    <dialog ref={ref} aria-label={label} onCancel={onClose} className={closeId ? 'reader' : 'information'}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="sheet">
        <button className="dismiss" id={closeId} aria-label={t('close')} onClick={onClose}><X size={21} /></button>
        {children}
      </div>
    </dialog>
  );
}
