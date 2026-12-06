import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { UI_STRINGS } from '../lib/constants';
import { cn } from '../lib/utils';

type Theme = 'light' | 'dark';

function getInitialTheme(): Theme {
  try {
    const saved = window.localStorage.getItem('mdp-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeToggle({ showLabel = false }: { showLabel?: boolean }) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('mdp-theme', theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const toggle = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <button
      type="button"
      aria-label={UI_STRINGS.common.themeToggle}
      title={UI_STRINGS.common.themeToggle}
      onClick={toggle}
      className={cn(
        'flex h-[48px] items-center rounded-[12px] font-semibold text-[15px] text-[var(--muted)] transition-colors duration-150 hover:bg-[var(--soft)] hover:text-[var(--text)] cursor-pointer',
        showLabel ? 'w-full gap-3 px-3.5' : 'w-[48px] justify-center'
      )}
    >
          { theme === 'dark' ? (
            <Sun className="h-5 w-5 shrink-0" />
          ) : (
      <Moon className="h-5 w-5 shrink-0" />
      )}
      {showLabel && (
        <span>
          {UI_STRINGS.nav.theme} ({theme === 'dark' ? UI_STRINGS.nav.themeDark : UI_STRINGS.nav.themeLight})
        </span>
      )}
    </button >
  );
}
