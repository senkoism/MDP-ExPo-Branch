import { Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { UI_STRINGS } from '../lib/constants';
import { prodiFromNpm } from '../lib/prodi';
import { formatJoinedDate } from '../lib/time';
import type { User } from '../types/user';
import { UserAvatar } from './UserAvatar';
import { Button } from './ui/button';

export interface ProfileHeaderProps {
  profileUser: User;
  isOwner: boolean;
  postCount: number;
  collabCount: number;
}

export function ProfileHeader({
  profileUser,
  isOwner,
  postCount,
  collabCount,
}: ProfileHeaderProps) {
  const navigate = useNavigate();

  const derivedProdi = prodiFromNpm(profileUser.npm);
  const headline =
    profileUser.role === 'internal'
      ? UI_STRINGS.rails.internalHeadline(derivedProdi)
      : UI_STRINGS.rails.externalHeadline;

  return (
    <header className="border-b border-[var(--line)]">
      {/* Fixed banner */}
      <div className="h-[120px] border-b border-[var(--line)] bg-[var(--soft)] min-[720px]:h-[160px]" />

      {/* Overlapping avatar + Edit button */}
      <div className="-mt-12 flex items-end justify-between px-5 min-[720px]:-mt-[60px]">
        <UserAvatar
          name={profileUser.name}
          avatarUrl={profileUser.avatarUrl}
          size="xl"
          className="rounded-full ring-4 ring-[var(--bg)]"
        />
        {isOwner && (
          <Button
            variant="outline"
            size="sm"
            className="mb-2"
            onClick={() => navigate('/settings')}
          >
            {UI_STRINGS.profile.editProfile}
          </Button>
        )}
      </div>

      {/* Identity & bio */}
      <div className="px-5 pb-4 pt-3">
        <h1 className="font-heading text-[26px] font-extrabold text-[var(--text)]">
          {profileUser.name}
        </h1>
        <p className="mt-0.5 text-[15px] text-[var(--muted)]">{headline}</p>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4" aria-hidden="true" />
            <span>{UI_STRINGS.profile.joined(formatJoinedDate(profileUser.createdAt))}</span>
          </span>
          {profileUser.role === 'internal' && (
            <span>
              <strong className="font-semibold text-[var(--text)]">{postCount}</strong>{' '}
              {UI_STRINGS.profile.postsCountLabel} ·{' '}
              <strong className="font-semibold text-[var(--text)]">{collabCount}</strong>{' '}
              {UI_STRINGS.profile.collabCountLabel}
            </span>
          )}
        </div>

        {profileUser.bio && (
          <p className="mt-3 whitespace-pre-wrap text-[16px] text-[var(--text)]">
            {profileUser.bio}
          </p>
        )}
      </div>
    </header>
  );
}

