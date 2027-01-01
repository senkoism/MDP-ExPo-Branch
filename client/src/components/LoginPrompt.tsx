import { Layers, X } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { UI_STRINGS } from '../lib/constants';
import { Button } from './ui/button';

export type LoginPromptAction = 'like' | 'comment' | 'save' | 'share' | 'detail' | 'report';

export interface LoginPromptProps {
  open: boolean;
  action?: LoginPromptAction;
  authorName?: string;
  onClose: () => void;
}

const ACTION_TITLES: Record<LoginPromptAction, string> = {
  like: UI_STRINGS.guestPrompt.likeTitle,
  comment: UI_STRINGS.guestPrompt.commentTitle,
  save: UI_STRINGS.guestPrompt.saveTitle,
  share: UI_STRINGS.guestPrompt.shareTitle,
  detail: UI_STRINGS.guestPrompt.detailTitle,
  report: UI_STRINGS.guestPrompt.reportTitle,
};

export function LoginPrompt({
  open,
  action = 'detail',
  authorName,
  onClose,
}: LoginPromptProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const from = `${location.pathname}${location.search}`;

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const title = ACTION_TITLES[action] ?? UI_STRINGS.guestPrompt.title;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-prompt-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[380px] rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-6 text-center shadow-[var(--shadow)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={UI_STRINGS.composer.closeAria}
          className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--text)] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mx-auto grid h-14 w-14 place-items-center rounded-[16px] bg-[var(--hi)] text-[var(--on-hi)]">
          <Layers className="h-7 w-7" aria-hidden="true" />
        </div>

        <h2 id="login-prompt-title" className="mt-4 font-heading text-[20px] font-bold text-[var(--text)]">
          {title}
        </h2>
        <p className="mt-2 text-[14px] text-[var(--muted)]">
          {authorName ? `${authorName} · ` : ''}
          {UI_STRINGS.guestPrompt.description}
        </p>

        <div className="mt-5 flex flex-col items-center gap-3">
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => {
              onClose();
              navigate('/register', { state: { from } });
            }}
          >
            {UI_STRINGS.guestPrompt.register}
          </Button>
          <Link
            to="/login"
            state={{ from }}
            onClick={onClose}
            className="text-[14px] font-semibold text-[var(--hi)] hover:underline"
          >
            {UI_STRINGS.guestPrompt.login}
          </Link>
        </div>
      </div>
    </div>
  );
}
