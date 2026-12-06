import { Bell, Layers, Plus, Settings } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UI_STRINGS } from '../lib/constants';
import { Button } from './ui/button';

export function MobileHeader() {
  const { viewRole, unreadCount, openCreateComposer } = useAuth();
  const navigate = useNavigate();

  if (viewRole === 'guest') {
    return (
      <header className="sticky top-0 z-40 flex h-[56px] items-center justify-between border-b border-[var(--line)] bg-[var(--bg)] px-3 pt-[env(safe-area-inset-top)] min-[720px]:hidden">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[var(--hi)] text-[var(--on-hi)]">
            <Layers className="h-4 w-4" />
          </span>
          <span className="font-heading text-[20px] font-extrabold text-[var(--text)]">
            {UI_STRINGS.brandName}
          </span>
        </Link>

        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
            {UI_STRINGS.nav.login}
          </Button>
          <Button variant="primary" size="sm" onClick={() => navigate('/register')}>
            {UI_STRINGS.nav.register}
          </Button>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 flex h-[56px] items-center justify-between border-b border-[var(--line)] bg-[var(--bg)] px-3 pt-[env(safe-area-inset-top)] min-[720px]:hidden">
      <div className="flex w-[96px] items-center">
        {viewRole === 'internal' ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={UI_STRINGS.nav.createPostAria}
            onClick={openCreateComposer}
          >
            <Plus className="h-5 w-5" />
          </Button>
        ) : (
          <span className="h-[44px] w-[44px]" aria-hidden="true" />
        )}
      </div>

      <Link to="/" className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[var(--hi)] text-[var(--on-hi)]">
          <Layers className="h-4 w-4" />
        </span>
        <span className="font-heading text-[20px] font-extrabold text-[var(--text)]">
          {UI_STRINGS.brandName}
        </span>
      </Link>

      <div className="flex w-[96px] items-center justify-end">
        <Button
          variant="ghost"
          size="icon"
          aria-label={UI_STRINGS.nav.notifications}
          onClick={() => navigate('/notifications')}
          className="relative"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--alt)] px-1 text-[11px] font-semibold leading-none text-[var(--on-alt)]">
              {unreadCount}
            </span>
          )}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={UI_STRINGS.nav.settings}
          onClick={() => navigate('/settings')}
        >
          <Settings className="h-5 w-5" />
        </Button>
      </div>
    </header>
  );
}

