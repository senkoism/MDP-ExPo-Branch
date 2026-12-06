import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { UI_STRINGS } from '../lib/constants';
import { Button } from './ui/button';

export interface PageHeaderProps {
  title: string;
  onBack?: () => void;
  action?: ReactNode;
  children?: ReactNode;
}

export function PageHeader({ title, onBack, action, children }: PageHeaderProps) {
  return (
    <header className="sticky top-[calc(56px+env(safe-area-inset-top))] z-20 border-b border-[var(--line)] bg-[var(--bg)] min-[720px]:top-0">
      <div className="flex h-[56px] items-center gap-2 px-4">
        {onBack && (
          <Button
            variant="ghost"
            size="iconSm"
            aria-label={UI_STRINGS.postDetail.backAria}
            onClick={onBack}
            className="shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
        )}
        <h1 className="min-w-0 flex-1 truncate font-heading text-[20px] font-bold text-[var(--text)]">
          {title}
        </h1>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children && <div className="px-4 pb-3">{children}</div>}
    </header>
  );
}

