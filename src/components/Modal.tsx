import { MotionConfig } from 'motion/react';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

export default function Modal({ label, onClose, children }: {
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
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
    <dialog ref={ref} aria-label={label} onCancel={onClose} className="w-screen h-dvh max-w-none max-h-none bg-transparent backdrop:bg-transparent">
      <div className="fixed inset-0 flex items-center justify-center p-3 sm:p-6 md:p-8">
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </div>
    </dialog>
  );
}
