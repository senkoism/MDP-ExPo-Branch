import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 h-[26px] px-2.5 rounded-full border border-transparent text-[13px] font-semibold leading-none whitespace-nowrap',
  {
    variants: {
      variant: {
        hi: 'bg-[var(--hi)] text-[var(--on-hi)]',
        alt: 'bg-[var(--alt)] text-[var(--on-alt)]',
        soft: 'bg-[var(--soft)] text-[var(--text)] border-[var(--line)]',
      },
    },
    defaultVariants: {
      variant: 'soft',
    },
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
  VariantProps<typeof badgeVariants> {
  icon?: ReactNode;
}

export function Badge({ className, variant, icon, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {icon && <span className="inline-flex items-center [&>svg]:h-3.5 [&>svg]:w-3.5">{icon}</span>}
      {children}
    </span>
  );
}
