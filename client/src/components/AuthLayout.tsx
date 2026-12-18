import { Layers } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { UI_STRINGS } from '../lib/constants';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[var(--bg)] px-5 py-8 text-[var(--text)]">
      <Link to="/" className="mb-6 flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--hi)] text-[var(--on-hi)]">
          <Layers className="h-5 w-5" />
        </span>
        <span className="font-heading text-[22px] font-extrabold text-[var(--text)]">
          {UI_STRINGS.brandName}
        </span>
      </Link>

      <div className="w-full max-w-[420px] rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow)] sm:p-8">
        {children}
      </div>

      <Link
        to="/"
        className="mt-5 text-[14px] font-medium text-[var(--muted)] hover:text-[var(--text)] hover:underline"
      >
        {UI_STRINGS.auth.continueAsGuest}
      </Link>
    </div>
  );
}

