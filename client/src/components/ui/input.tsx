import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { cn } from '../../lib/utils';

interface BaseFieldProps {
  label?: string;
  error?: string;
  id?: string;
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement>, BaseFieldProps {
  icon?: ReactNode;
}

export function Input({ label, error, icon, id, className, ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-[14px] font-medium text-[var(--text)]">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 text-[var(--muted)] flex items-center">
            {icon}
          </span>
        )}
        <input
          id={id}
          className={cn(
            'h-[46px] w-full rounded-[12px] border-[1.5px] border-[var(--line)] bg-[var(--surface)] px-3.5 text-[15px] text-[var(--text)] placeholder:text-[var(--muted)] transition-[border-color,box-shadow] duration-150 focus:border-[var(--ring)] focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_25%,transparent)] focus:outline-none disabled:opacity-40',
            icon ? 'pl-10' : '',
            className
          )}
          {...props}
        />
      </div>
      {error && <p className="text-[13px] text-[var(--muted)]">{error}</p>}
    </div>
  );
}

export function SearchInput({ className, ...props }: InputProps) {
  return <Input className={cn('rounded-full', className)} {...props} />;
}

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement>,
    BaseFieldProps {}

export function Textarea({ label, error, id, className, ...props }: TextareaProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-[14px] font-medium text-[var(--text)]">
          {label}
        </label>
      )}
      <textarea
        id={id}
        className={cn(
          'min-h-[112px] w-full rounded-[12px] border-[1.5px] border-[var(--line)] bg-[var(--surface)] p-3.5 text-[15px] text-[var(--text)] placeholder:text-[var(--muted)] transition-[border-color,box-shadow] duration-150 focus:border-[var(--ring)] focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_25%,transparent)] focus:outline-none disabled:opacity-40',
          className
        )}
        {...props}
      />
      {error && <p className="text-[13px] text-[var(--muted)]">{error}</p>}
    </div>
  );
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement>, BaseFieldProps {}

export function Select({ label, error, id, className, children, ...props }: SelectProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-[14px] font-medium text-[var(--text)]">
          {label}
        </label>
      )}
      <select
        id={id}
        className={cn(
          'h-[46px] w-full rounded-[12px] border-[1.5px] border-[var(--line)] bg-[var(--surface)] px-3.5 text-[15px] text-[var(--text)] transition-[border-color,box-shadow] duration-150 focus:border-[var(--ring)] focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_25%,transparent)] focus:outline-none disabled:opacity-40',
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-[13px] text-[var(--muted)]">{error}</p>}
    </div>
  );
}

