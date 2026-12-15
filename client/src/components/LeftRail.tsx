import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UI_STRINGS } from '../lib/constants';
import { prodiFromNpm } from '../lib/prodi';
import { UserAvatar } from './UserAvatar';
import { Button } from './ui/button';

export function LeftRail() {
  const { user, viewRole } = useAuth();
  const navigate = useNavigate();

  if (viewRole === 'guest' || !user) {
    return (
      <div className="sticky top-5 overflow-hidden rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]">
        <h2 className="font-heading text-[20px] font-bold text-[var(--text)]">
          {UI_STRINGS.rails.joinTitle}
        </h2>
        <p className="mt-1.5 text-[14px] text-[var(--muted)]">
          {UI_STRINGS.rails.joinDesc}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="accent" size="sm" onClick={() => navigate('/register')}>
            {UI_STRINGS.nav.register}
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate('/login')}>
            {UI_STRINGS.nav.login}
          </Button>
        </div>
      </div>
    );
  }

  const derivedProdi = prodiFromNpm(user.npm);
  const headline =
    user.role === 'internal'
      ? UI_STRINGS.rails.internalHeadline(derivedProdi)
      : UI_STRINGS.rails.externalHeadline;

  return (
    <div className="sticky top-5 overflow-hidden rounded-[16px] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow)]">
      <div className="h-[56px] border-b border-[var(--line)] bg-[var(--soft)]" />
      <div className="px-4 pb-4 -mt-7">
        <UserAvatar
          name={user.name}
          avatarUrl={user.avatarUrl}
          size="lg"
          className="rounded-full ring-[3px] ring-[var(--surface)]"
        />
        <h2 className="mt-2 font-heading text-[20px] font-bold text-[var(--text)] truncate">
          {user.name}
        </h2>
        <p className="mt-0.5 text-[14px] text-[var(--muted)]">{headline}</p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3 h-[32px] text-[14px]"
          onClick={() => navigate(`/profile/${user._id}`)}
        >
          {UI_STRINGS.rails.viewProfile}
        </Button>
      </div>
    </div>
  );
}

