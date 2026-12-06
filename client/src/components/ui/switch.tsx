import { cn } from '../../lib/utils';

export interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  id?: string;
  label?: string;
  disabled?: boolean;
}

export function Switch({ checked, onCheckedChange, id, label, disabled }: SwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'relative inline-flex h-[28px] w-[48px] shrink-0 cursor-pointer items-center rounded-full border border-[var(--line)] transition-colors duration-150 disabled:opacity-40',
        checked ? 'bg-[var(--hi)] border-[var(--hi)]' : 'bg-[var(--soft)]'
      )}
    >
      <span
        className={cn(
          'pointer-events-none block h-[22px] w-[22px] rounded-full bg-[var(--surface)] shadow-sm transition-transform duration-150',
          checked ? 'translate-x-[22px]' : 'translate-x-[2px]'
        )}
      />
    </button>
  );
}

