import type { ReactNode } from 'react';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
}

export function Dialog({ open, onClose, title, description, children }: DialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="dialog-title" className="text-[20px] font-bold text-[var(--text)]">
          {title}
        </h2>
        {description && (
          <p className="mt-2 text-[15px] text-[var(--muted)]">{description}</p>
        )}
        {children && <div className="mt-5 flex flex-wrap justify-end gap-2.5">{children}</div>}
      </div>
    </div>
  );
}

