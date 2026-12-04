import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function MediaDialog({ title, closeLabel, onClose, children }: {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const label = useId();

  useEffect(() => {
    const element = dialog.current;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    element?.showModal();
    return () => element?.close();
  }, []);

  function close() {
    dialog.current?.close();
    opener.current?.focus();
    onClose();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={label}
      className="organic-dialog"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="dialog-inner">
        <header>
          <h2 id={label}>{title}</h2>
          <button type="button" className="market-icon" onClick={close} aria-label={closeLabel}><X size={21} aria-hidden="true" /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
