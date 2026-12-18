import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { ComposerDialog } from './ComposerDialog';
import { MobileHeader } from './MobileHeader';
import { Sidebar } from './Sidebar';
import { TabBar } from './TabBar';

const AUTH_ROUTES = ['/login', '/register', '/verify-otp'];

export function PageShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const isAuthRoute = AUTH_ROUTES.includes(pathname);

  if (isAuthRoute) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)] min-[720px]:flex">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileHeader />
        <main className="main-region flex-1 min-w-0 px-5 pb-[calc(76px+env(safe-area-inset-bottom))] min-[720px]:pb-10">
          {children}
        </main>
      </div>
      <TabBar />
      <ComposerDialog />
    </div>
  );
}

