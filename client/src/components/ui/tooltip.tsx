import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { cn } from '../../lib/utils';

interface TooltipGroupContextValue {
  openDelay: () => number;
  markShown: () => void;
  reset: () => void;
}

const TooltipGroupContext = createContext<TooltipGroupContextValue | null>(null);

export function TooltipGroup({ children }: { children: ReactNode }) {
  const warmRef = useRef(false);
  const resetTimerRef = useRef<number | null>(null);

  const openDelay = useCallback(() => (warmRef.current ? 0 : 500), []);

  const markShown = useCallback(() => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    warmRef.current = true;
  }, []);

  const reset = useCallback(() => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      warmRef.current = false;
    }, 150);
  }, []);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  return (
    <TooltipGroupContext.Provider value={{ openDelay, markShown, reset }}>
      {children}
    </TooltipGroupContext.Provider>
  );
}

export interface TooltipProps {
  label: string;
  children: ReactNode;
  className?: string;
}

export function Tooltip({ label, children, className }: TooltipProps) {
  const group = useContext(TooltipGroupContext);
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const handleMouseEnter = () => {
    clearTimer();
    const delay = group ? group.openDelay() : 500;
    if (delay === 0) {
      setVisible(true);
      group?.markShown();
      return;
    }
    timerRef.current = window.setTimeout(() => {
      setVisible(true);
      group?.markShown();
    }, delay);
  };

  const handleMouseLeave = () => {
    clearTimer();
    setVisible(false);
    group?.reset();
  };

  const handleFocus = () => {
    clearTimer();
    setVisible(true);
  };

  const handleBlur = () => {
    clearTimer();
    setVisible(false);
  };

  return (
    <span
      className={cn('relative inline-flex', className)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      {children}
      {visible && (
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-[8px] bg-[var(--text)] px-2.5 py-1 text-[12px] font-medium text-[var(--bg)] shadow-[var(--shadow)]"
        >
          {label}
        </span>
      )}
    </span>
  );
}

