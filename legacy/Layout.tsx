import type { ReactNode } from 'react';
import { Navbar } from './Navbar';
import { TabBar } from './TabBar';

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)]">
      <Navbar />
      <main className="mx-auto max-w-[1040px] px-5 pt-6 pb-28 min-[720px]:pb-12">
        {children}
      </main>
      <TabBar />
    </div>
  );
}

