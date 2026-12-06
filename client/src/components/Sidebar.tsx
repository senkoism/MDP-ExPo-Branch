import {
  Bell,
  House,
  Layers,
  LogIn,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  User,
  UserPlus,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSidebar } from '../hooks/useSidebar';
import { UI_STRINGS } from '../lib/constants';
import { cn } from '../lib/utils';
import { ThemeToggle } from './ThemeToggle';

export function Sidebar() {
  const {
    user,
    viewRole,
    unreadCount,
    openCreateComposer,
    setDevViewRole,
  } = useAuth();
  const { expanded, toggle } = useSidebar();
  const navigate = useNavigate();

  const navItems = user
    ? [
      { to: '/', label: UI_STRINGS.nav.home, icon: House, end: true },
      { to: '/explore', label: UI_STRINGS.nav.explore, icon: Search, end: false },
      {
        to: '/notifications',
        label: UI_STRINGS.nav.notifications,
        icon: Bell,
        end: false,
        badge: unreadCount > 0 ? unreadCount : undefined,
      },
      { to: `/profile/${user._id}`, label: UI_STRINGS.nav.profile, icon: User, end: false },
      { to: '/settings', label: UI_STRINGS.nav.settings, icon: Settings, end: false },
    ]
    : [
      { to: '/', label: UI_STRINGS.nav.home, icon: House, end: true },
      { to: '/explore', label: UI_STRINGS.nav.explore, icon: Search, end: false },
    ];

  return (
    <aside
      aria-label={UI_STRINGS.nav.sidebarAria}
      className={cn(
        'sticky top-0 z-30 hidden h-dvh shrink-0 flex-col border-r border-[var(--line)] bg-[var(--surface)] p-3 transition-[width] duration-200 min-[720px]:flex',
        expanded ? 'w-[240px]' : 'w-[72px]'
      )}
    >
      {/* Top row: brand (expanded only) + toggle */}
      <div className="mb-2 flex h-[48px] items-center gap-2">
        {expanded && (
          <Link to="/" className="flex min-w-0 items-center gap-2.5 pl-1">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--hi)] text-[var(--on-hi)]">
              <Layers className="h-5 w-5" />
            </span>
            <span className="truncate font-heading text-[20px] font-extrabold text-[var(--text)]">
              {UI_STRINGS.brandName}
            </span>
          </Link>
        )}

        <button
          type="button"
          onClick={toggle}
          aria-expanded={expanded}
          aria-label={expanded ? UI_STRINGS.nav.collapseMenu : UI_STRINGS.nav.expandMenu}
          title={expanded ? UI_STRINGS.nav.collapseMenu : UI_STRINGS.nav.expandMenu}
          className={cn(
            'flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[12px] text-[var(--muted)] transition-colors duration-150 hover:bg-[var(--soft)] hover:text-[var(--text)] cursor-pointer',
            expanded && 'ml-auto'
          )}
        >
          {expanded ? (
            <PanelLeftClose className="h-5 w-5" />
          ) : (
            <PanelLeftOpen className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* + Post button (internal only) */}
      {viewRole === 'internal' && (
        <button
          type="button"
          onClick={openCreateComposer}
          aria-label={UI_STRINGS.nav.createPostAria}
          title={UI_STRINGS.nav.post}
          className={cn(
            'mb-2 flex h-[48px] items-center rounded-[12px] bg-[var(--alt)] font-semibold text-[15px] text-[var(--on-alt)] transition-transform duration-150 active:scale-[0.97] cursor-pointer',
            expanded ? 'w-full gap-3 px-3.5' : 'w-[48px] justify-center'
          )}
        >
          <Plus className="h-5 w-5 shrink-0" />
          {expanded && <span>{UI_STRINGS.nav.post}</span>}
        </button>
      )}

      {/* Navigation items */}
        <nav aria-label={UI_STRINGS.nav.mainNavAria} className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                aria-label={item.label}
                title={item.label}
                className={({ isActive }) =>
                  cn(
                    'relative flex h-[48px] items-center rounded-[12px] font-semibold text-[15px] transition-colors duration-150',
                    expanded ? 'w-full gap-3 px-3.5' : 'w-[48px] justify-center',
                    isActive
                      ? 'bg-[var(--hi)] text-[var(--on-hi)]'
                      : 'text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--text)]'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    {expanded && (
                      <span
                        aria-current={isActive ? 'page' : undefined}
                        className="truncate"
                      >
                        {item.label}
                      </span>
                    )}
                    {typeof item.badge === 'number' && (
                      <span
                        className={cn(
                          'flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--alt)] px-1 text-[11px] font-semibold leading-none text-[var(--on-alt)]',
                          expanded ? 'ml-auto' : 'absolute right-1.5 top-1.5'
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="mt-auto flex flex-col gap-1.5 pt-3">
          {/* Temporary dev role switch (removed in Phase 2) */}
          {expanded && (
            <div
              role="group"
              aria-label={UI_STRINGS.nav.devRoleAria}
              className="mb-1 flex items-center justify-between gap-1 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] p-1 text-[11px]"
            >
              {(['internal', 'external', 'guest'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setDevViewRole(r)}
                  className={cn(
                    'flex-1 rounded-[8px] py-1 font-semibold cursor-pointer',
                    viewRole === r
                      ? 'bg-[var(--hi)] text-[var(--on-hi)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  )}
                >
                  {UI_STRINGS.nav.devRoles[r]}
                </button>
              ))}
            </div>
          )}

          {viewRole === 'guest' && (
            <>
              <button
                type="button"
                onClick={() => navigate('/login')}
                aria-label={UI_STRINGS.nav.login}
                title={UI_STRINGS.nav.login}
                className={cn(
                  'flex h-[48px] items-center rounded-[12px] border-2 border-[var(--text)] font-semibold text-[15px] text-[var(--text)] hover:bg-[var(--soft)] cursor-pointer',
                  expanded ? 'w-full gap-3 px-3.5' : 'w-[48px] justify-center'
                )}
              >
                <LogIn className="h-5 w-5 shrink-0" />
                {expanded && <span>{UI_STRINGS.nav.login}</span>}
              </button>
              <button
                type="button"
                onClick={() => navigate('/register')}
                aria-label={UI_STRINGS.nav.register}
                title={UI_STRINGS.nav.register}
                className={cn(
                  'flex h-[48px] items-center rounded-[12px] bg-[var(--hi)] font-semibold text-[15px] text-[var(--on-hi)] hover:opacity-95 cursor-pointer',
                  expanded ? 'w-full gap-3 px-3.5' : 'w-[48px] justify-center'
                )}
              >
                <UserPlus className="h-5 w-5 shrink-0" />
                {expanded && <span>{UI_STRINGS.nav.register}</span>}
              </button>
            </>
          )}

          <div className={cn('flex items-center', expanded ? 'px-1' : 'justify-center')}>
            <ThemeToggle showLabel={expanded} />
          </div>
        </div>
    </aside>
  );
}

