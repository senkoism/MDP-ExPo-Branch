import { Bell, Bookmark, Compass, House, Layers, Plus, User } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UI_STRINGS } from '../lib/constants';
import { cn } from '../lib/utils';
import { ThemeToggle } from './ThemeToggle';
import { Button } from './ui/button';

export function Navbar() {
  const { user, unreadCount, loginAsRole } = useAuth();
  const navigate = useNavigate();

  const navItems = user
    ? [
        { to: '/', label: UI_STRINGS.nav.home, icon: House, end: true },
        { to: '/search', label: UI_STRINGS.nav.search, icon: Compass, end: false },
        { to: '/saved', label: UI_STRINGS.nav.saved, icon: Bookmark, end: false },
        { to: `/profile/${user._id}`, label: UI_STRINGS.nav.profile, icon: User, end: false },
      ]
    : [
        { to: '/', label: UI_STRINGS.nav.home, icon: House, end: true },
        { to: '/search', label: UI_STRINGS.nav.search, icon: Compass, end: false },
      ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--bg)]">
      <div className="mx-auto flex h-[64px] max-w-[1040px] items-center justify-between gap-3 px-5">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[var(--hi)] text-[var(--on-hi)]">
            <Layers className="h-5 w-5" />
          </span>
          <span className="font-heading text-[20px] font-extrabold tracking-tight text-[var(--text)]">
            {UI_STRINGS.brandName}
          </span>
        </Link>

        {/* Preview role switcher for view-first testing */}
        <div className="hidden lg:flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-2 py-1 text-[12px]">
          <span className="px-1.5 text-[var(--muted)]">Preview:</span>
          {(['internal', 'external', 'guest'] as const).map((mode) => {
            const active =
              (mode === 'guest' && !user) || (user && user.role === mode);
            return (
              <button
                key={mode}
                type="button"
                onClick={() => loginAsRole(mode)}
                className={cn(
                  'rounded-full px-2.5 py-0.5 font-semibold capitalize cursor-pointer',
                  active
                    ? 'bg-[var(--hi)] text-[var(--on-hi)]'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                )}
              >
                {mode}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <nav aria-label="Navigasi utama" className="hidden min-[720px]:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex items-center gap-2 rounded-full px-3 py-2 text-[14px] font-semibold transition-colors duration-150',
                      isActive
                        ? 'bg-[var(--hi)] text-[var(--on-hi)]'
                        : 'text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--text)]'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      <span aria-current={isActive ? 'page' : undefined}>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {user?.role === 'internal' && (
            <Button
              size="sm"
              variant="accent"
              onClick={() => navigate('/post/new')}
              className="hidden sm:inline-flex"
            >
              <Plus className="h-4 w-4" />
              <span>{UI_STRINGS.nav.createPost}</span>
            </Button>
          )}

          {user ? (
            <Button
              variant="ghost"
              size="iconSm"
              aria-label={UI_STRINGS.nav.notifications}
              onClick={() => navigate('/notifications')}
              className="relative"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--alt)] px-1 text-[11px] font-bold text-[var(--on-alt)]">
                  {unreadCount}
                </span>
              )}
            </Button>
          ) : (
            <div className="flex items-center gap-1.5">
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
                {UI_STRINGS.nav.login}
              </Button>
              <Button size="sm" onClick={() => navigate('/register')}>
                {UI_STRINGS.nav.register}
              </Button>
            </div>
          )}

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

