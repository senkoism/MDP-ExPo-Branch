import { House, Search } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UI_STRINGS } from '../lib/constants';
import { cn } from '../lib/utils';
import { UserAvatar } from './UserAvatar';

export function TabBar() {
  const { user } = useAuth();

  return (
    <nav
      aria-label={UI_STRINGS.nav.mainNavAria}
      className="fixed inset-x-0 bottom-0 z-40 flex h-[calc(56px+env(safe-area-inset-bottom))] items-center justify-around border-t border-[var(--line)] bg-[var(--bg)] pb-[env(safe-area-inset-bottom)] min-[720px]:hidden"
    >
      <NavLink
        to="/"
        end
        aria-label={UI_STRINGS.nav.home}
        className={({ isActive }) =>
          cn(
            'grid h-[40px] w-[64px] place-items-center rounded-full transition-colors duration-150',
            isActive ? 'bg-[var(--hi)] text-[var(--on-hi)]' : 'text-[var(--muted)]'
          )
        }
      >
        <House className="h-6 w-6" aria-hidden="true" />
      </NavLink>

      <NavLink
        to="/explore"
        aria-label={UI_STRINGS.nav.explore}
        className={({ isActive }) =>
          cn(
            'grid h-[40px] w-[64px] place-items-center rounded-full transition-colors duration-150',
            isActive ? 'bg-[var(--hi)] text-[var(--on-hi)]' : 'text-[var(--muted)]'
          )
        }
      >
        <Search className="h-6 w-6" aria-hidden="true" />
      </NavLink>

      {user && (
        <NavLink
          to={`/profile/${user._id}`}
          aria-label={UI_STRINGS.nav.profile}
          className="grid h-[40px] w-[64px] place-items-center"
        >
          {({ isActive }) => (
            <UserAvatar
              name={user.name}
              avatarUrl={user.avatarUrl}
              size="sm"
              className={cn(
                'rounded-full',
                isActive && 'ring-2 ring-[var(--hi)]'
              )}
            />
          )}
        </NavLink>
      )}
    </nav>
  );
}
