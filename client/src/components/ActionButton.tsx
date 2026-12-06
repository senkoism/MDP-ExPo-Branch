import { useState, type MouseEvent, type ReactNode } from 'react';
import { cn } from '../lib/utils';

export interface ActionButtonProps {
  icon: ReactNode;
  label: string;
  count?: number;
  pressed?: boolean;
  variant?: 'default' | 'solid' | 'bare';
  onClick: () => void;
  className?: string;
}

export function ActionButton({
  icon,
  label,
  count,
  pressed = false,
  variant = 'default',
  onClick,
  className,
}: ActionButtonProps) {
  const [animating, setAnimating] = useState(false);

    const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      setAnimating(true);
      onClick();
      window.setTimeout(() => setAnimating(false), 360);
    };

    const isBare = variant === 'bare';
    const isSolidPressed = variant === 'solid' && pressed;
    const hasCount = typeof count === 'number';

    return (
      <button
        type="button"
        aria-pressed={pressed}
        aria-label={label}
        onClick={handleClick}
        className={cn(
          'inline-flex h-[40px] items-center justify-center gap-1.5 rounded-full text-[14px] font-semibold transition-colors duration-150 cursor-pointer select-none',
          isBare
            ? cn(
              'border-0 bg-transparent px-2.5 hover:bg-[var(--soft)]',
              pressed ? 'text-[var(--hi)]' : 'text-[var(--muted)]'
            )
            : cn(
              'border-[1.5px]',
              hasCount ? 'px-3.5' : 'w-[40px] px-0',
              isSolidPressed
                ? 'border-[var(--hi)] bg-[var(--hi)] text-[var(--on-hi)]'
                : pressed
                  ? 'border-[var(--hi)] bg-[var(--soft)] text-[var(--hi)]'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--soft)]'
            ),
          className
        )}
      >
        <span
          className={cn(
            'inline-flex items-center [&>svg]:h-[18px] [&>svg]:w-[18px]',
            pressed && '[&>svg]:fill-current',
            animating && 'animate-pop'
          )}
        >
          {icon}
        </span>
        {hasCount && <span>{count}</span>}
      </button>
    );
  }
