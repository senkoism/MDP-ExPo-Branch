import { cn, getInitials } from '../lib/utils';

export interface UserAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showStatus?: boolean;
  className?: string;
}

export function UserAvatar({
  name,
  avatarUrl,
  size = 'md',
  showStatus = false,
  className,
}: UserAvatarProps) {
  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 text-[13px]'
      : size === 'lg'
        ?'h-14 w-14 text-[20px]'
        : size === 'xl'
    ? 'h-24 w-24 text-[34px] min-[720px]:h-[120px] min-[720px]:w-[120px] min-[720px]:text-[42px]'
    : 'h-[44px] w-[44px] text-[16px]';

  return (
    <div className={cn('relative inline-flex shrink-0', className)}>
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          className={cn(
            'rounded-full object-cover border border-[var(--line)] bg-[var(--alt)]',
            sizeClass
          )}
        />
      ) : (
        <div
          aria-label={name}
          className={cn(
            'flex items-center justify-center rounded-full bg-[var(--alt)] font-heading font-bold text-[var(--on-alt)]',
            sizeClass
          )}
        >
          {getInitials(name)}
        </div>
      )}
      {showStatus && (
        <span
          aria-hidden="true"
          className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[var(--surface)] bg-[var(--hi)]"
        />
      )}
    </div>
  );
}
