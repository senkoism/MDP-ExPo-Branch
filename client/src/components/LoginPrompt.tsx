import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UI_STRINGS } from '../lib/constants';
import { Button } from './ui/button';

export interface LoginPromptProps {
  open: boolean;
  onClose: () => void;
}

export function LoginPrompt({ open, onClose }: LoginPromptProps) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-prompt-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="login-prompt-title" className="font-heading text-[20px] font-bold text-[var(--text)]">
          {UI_STRINGS.guestPrompt.title}
        </h2>
        <p className="mt-2 text-[15px] text-[var(--muted)]">
          {UI_STRINGS.guestPrompt.description}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <Button variant="ghost" onClick={onClose}>
            {UI_STRINGS.guestPrompt.cancel}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              onClose();
              navigate('/register');
            }}
          >
            {UI_STRINGS.guestPrompt.register}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onClose();
              navigate('/login');
            }}
          >
            {UI_STRINGS.guestPrompt.login}
          </Button>
        </div>
      </div>
    </div>
  );
}
