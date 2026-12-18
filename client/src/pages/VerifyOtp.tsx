import { ArrowRight } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { useToast } from '../components/ui/toast';
import { useAuth } from '../context/AuthContext';
import { UI_STRINGS } from '../lib/constants';
import { verifyOtpSchema } from '../lib/validators';

interface VerifyState {
  name?: string;
  email?: string;
  npm?: string;
  from?: string;
}

export function VerifyOtp() {
  const { registerUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as VerifyState | null) ?? {};

  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(60);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleVerify = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = verifyOtpSchema.safeParse({ otp });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? UI_STRINGS.auth.otpPlaceholder);
      return;
    }
    registerUser(
      state.name || UI_STRINGS.common.guestName,
      state.email || 'user@mhs.mdp.ac.id',
      state.npm
    );
    showToast(UI_STRINGS.auth.verifyToast);
    navigate(state.from || '/', { replace: true });
  };

  const handleResend = () => {
    if (cooldown > 0) return;
    setCooldown(60);
    showToast(UI_STRINGS.auth.resendToast);
  };

  return (
      <AuthLayout>
        <div className="rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow)] sm:p-8">
          <h1 className="font-heading text-[26px] font-bold text-[var(--text)]">
            {UI_STRINGS.auth.verifyTitle}
          </h1>
          <p className="mt-2 text-[15px] text-[var(--muted)]">
            {UI_STRINGS.auth.verifySubtitle}
            {state.email ? ` (${state.email})` : ''}
          </p>

          <form onSubmit={handleVerify} className="mt-6 flex flex-col gap-4">
            <Input
              id="otp-code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              label={UI_STRINGS.auth.otpLabel}
              placeholder={UI_STRINGS.auth.otpPlaceholder}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
            />
            {error && (
              <p role="alert" className="text-[14px] font-medium text-[var(--text)]">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" className="w-full">
              <span>{UI_STRINGS.auth.verifyBtn}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-4 flex justify-center">
            <Button
              variant="ghost"
              size="sm"
              disabled={cooldown > 0}
              onClick={handleResend}
            >
              {cooldown > 0
                ? UI_STRINGS.auth.resendCooldown(cooldown)
                : UI_STRINGS.auth.resendOtp}
            </Button>
          </div>
        </div>
    </AuthLayout >
  );
}
