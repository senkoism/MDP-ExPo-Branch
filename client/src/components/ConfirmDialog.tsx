import { useEffect, useRef } from 'react';
import { UI_STRINGS } from '../lib/constants';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  onYes: () => void;
  onNo: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  onYes,
  onNo,
}: ConfirmDialogProps) {
  const noButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    noButtonRef.current?.focus();

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onNo();
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onNo]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onNo}
    >
      <div
        className="w-full max-w-[400px] rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="confirm-dialog-title"
          className="font-heading text-[20px] font-bold text-[var(--text)]"
        >
          {title}
        </h2>
        <p className="mt-1.5 text-[15px] text-[var(--muted)]">{description}</p>
        <div className="mt-5 flex gap-3">
          <button
            ref={noButtonRef}
            type="button"
            onClick={onNo}
            className="h-[44px] flex-1 rounded-[12px] bg-bad font-semibold text-[15px] text-bad-foreground transition-transform duration-150 active:scale-[0.97] cursor-pointer"
          >
            {UI_STRINGS.confirm.no}
          </button>
          <button
            type="button"
            onClick={onYes}
            className="h-[44px] flex-1 rounded-[12px] bg-ok font-semibold text-[15px] text-ok-foreground transition-transform duration-150 active:scale-[0.97] cursor-pointer"
          >
            {UI_STRINGS.confirm.yes}
          </button>
        </div>
      </div>
    </div>
  );
}

