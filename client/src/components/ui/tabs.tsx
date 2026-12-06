import { cn } from '../../lib/utils';

export interface TabOption<T extends string> {
  value: T;
  label: string;
}

export interface TabsProps<T extends string> {
  options: readonly TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
}

export function Tabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel = 'Filter',
  className,
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-full bg-[var(--soft)] p-1',
        className
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'h-[36px] rounded-full px-4 text-[14px] font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap',
              selected
                ? 'bg-[var(--surface)] text-[var(--text)] shadow-[var(--shadow)]'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

