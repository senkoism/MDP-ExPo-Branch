import { cva, type VariantProps } from 'class-variance-authority';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-[12px] font-semibold text-[15px] leading-none transition-transform duration-150 active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none cursor-pointer select-none',
  {
    variants: {
      variant: {
        primary: 'bg-[var(--hi)] text-[var(--on-hi)] hover:opacity-95',
        accent: 'bg-[var(--alt)] text-[var(--on-alt)] hover:opacity-95',
        outline: 'bg-transparent border-2 border-[var(--text)] text-[var(--text)] hover:bg-[var(--soft)]',
        ghost: 'bg-transparent text-[var(--text)] hover:bg-[var(--soft)]',
      },
      size: {
        sm: 'h-[36px] px-3.5 text-[14px]',
        md: 'h-[44px] px-4',
        lg: 'h-[52px] px-6 text-[16px]',
        icon: 'h-[44px] w-[44px] p-0',
        iconSm: 'h-[36px] w-[36px] p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

