import { AppWindow, FileText, Image, Lock, Video } from 'lucide-react';
import { forwardRef } from 'react';
import { STRINGS } from '../lib/strings';
import { cn } from '../lib/utils';
import type { PostType, ViewerRole } from '../types/post';
import type { User } from '../types/user';
import { UserAvatar } from './UserAvatar';

export interface PostComposerProps {
  viewer: ViewerRole;
  user: User | null;
  onOpenModal: (initialType: PostType) => void;
  onRequireLogin: () => void;
}

const QUICK_TYPES: readonly { type: PostType; icon: typeof AppWindow; label: string }[] = [
  { type: 'app', icon: AppWindow, label: STRINGS.composer.typeLabels.app },
  { type: 'photo', icon: Image, label: STRINGS.composer.typeLabels.photo },
  { type: 'video', icon: Video, label: STRINGS.composer.typeLabels.video },
  { type: 'paper', icon: FileText, label: STRINGS.composer.typeLabels.paper },
];

export const PostComposer = forwardRef<HTMLButtonElement, PostComposerProps>(
  function PostComposer({ viewer, user, onOpenModal, onRequireLogin }, ref) {
    const isLocked = viewer === 'external';
    const placeholder = user?.name
      ? STRINGS.composer.placeholderNamed(user.name.split(' ')[0])
      : STRINGS.composer.placeholderDefault;

    const handleCardClick = () => {
      if (viewer === 'guest') {
        onRequireLogin();
        return;
      }
      if (viewer === 'internal') {
        onOpenModal('app');
      }
    };

    const handleTypeClick = (type: PostType) => {
      if (viewer === 'guest') {
        onRequireLogin();
        return;
      }
      if (viewer === 'internal') {
        onOpenModal(type);
      }
    };

    return (
      <section
        aria-label="Buat karya baru"
        className={cn(
          'rounded-[16px_16px_0_16px] border-[3px] border-[var(--line)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] transition-colors duration-150',
          !isLocked && 'hover:border-[var(--hi)] focus-within:border-[var(--hi)]'
        )}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            ref={ref}
            type="button"
            disabled={isLocked}
            onClick={handleCardClick}
            className={cn(
              'flex flex-1 items-center gap-3 rounded-[12px] text-left transition-opacity',
              isLocked ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
            )}
          >
            <UserAvatar
              name={user?.name ?? 'MDP'}
              avatarUrl={user?.avatarUrl}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-medium text-[var(--muted)]">
                {isLocked ? STRINGS.composer.lockedNote : placeholder}
              </p>
            </div>
            {isLocked && (
              <Lock className="h-5 w-5 shrink-0 text-[var(--muted)]" aria-hidden="true" />
            )}
          </button>

          <div className="flex items-center gap-1.5 self-end sm:self-center">
            {QUICK_TYPES.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.type}
                  type="button"
                  disabled={isLocked}
                  aria-label={item.label}
                  onClick={() => handleTypeClick(item.type)}
                  className={cn(
                    'inline-flex h-[40px] w-[40px] items-center justify-center rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[var(--text)] transition-colors duration-150',
                    isLocked
                      ? 'cursor-not-allowed opacity-40'
                      : 'cursor-pointer hover:border-[var(--hi)] hover:bg-[var(--soft)] hover:text-[var(--hi)]'
                  )}
                >
                  <Icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>
      </section>
    );
  }
);

