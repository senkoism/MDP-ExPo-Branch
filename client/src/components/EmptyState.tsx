import type { ReactNode } from 'react';
import { Button } from './ui/button';

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
      <div className="flex flex-col items-center justify-center rounded-[16px] border border-[var(--line)] bg-[var(--surface)] px-6 py-12 text-center shadow-[var(--shadow)]">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--soft)] text-[var(--hi)] [&>svg]:h-7 [&>svg]:w-7">
          {icon}
        </div>
        <h3 className="font-heading text-[20px] font-bold text-[var(--text)]">{title}</h3>
        <p className="mt-2 max-w-[380px] text-[15px] text-[var(--muted)]">{description}</p>
        {actionLabel && onAction && (
          <Button className="mt-5" onClick={onAction}>
            {actionLabel}
          </Button>
        )}
      </div>
      );
}
