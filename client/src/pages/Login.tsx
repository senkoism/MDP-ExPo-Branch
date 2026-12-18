import { ArrowRight, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { useAuth } from '../context/AuthContext';
import { UI_STRINGS } from '../lib/constants';
import { loginSchema } from '../lib/validators';

export function Login() {
  const { loginWithEmail } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e: FormEvent) => {
      e.preventDefault();
      setError('');
      const parsed = loginSchema.safeParse({ email, password });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Periksa kembali input Anda');
        return;
      }
      setSubmitting(true);
      try {
        await loginWithEmail(parsed.data.email, parsed.data.password);
        navigate(from, { replace: true });
      } catch (err) {
        setError(getApiErrorMessage(err, 'Email atau kata sandi salah'));
      } finally {
        setSubmitting(false);
      }
    };

    return (
          <AuthLayout>
            <div className="rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow)] sm:p-8">
              <h1 className="font-heading text-[26px] font-bold text-[var(--text)]">
                {UI_STRINGS.auth.loginTitle}
              </h1>
              <p className="mt-2 text-[15px] text-[var(--muted)]">
                {UI_STRINGS.auth.loginSubtitle}
              </p>

              <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
                <Input
                  id="login-email"
                  type="email"
                  label={UI_STRINGS.auth.emailLabel}
                  placeholder={UI_STRINGS.auth.emailPlaceholder}
                  icon={<Mail className="h-4 w-4" />}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Input
                  id="login-password"
                  type="password"
                  label={UI_STRINGS.auth.passwordLabel}
                  placeholder={UI_STRINGS.auth.passwordPlaceholder}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                {error && (
                  <p role="alert" className="text-[14px] font-medium text-[var(--text)]">
                    {error}
                  </p>
                )}
                <Button type="submit" size="lg" className="mt-2 w-full" disabled={submitting}>
                  <span>{UI_STRINGS.auth.loginBtn}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>

              <p className="mt-6 text-center text-[14px] text-[var(--muted)]">
                {UI_STRINGS.auth.noAccount}{' '}
                <Link to="/register" state={{ from }} className="font-semibold text-[var(--hi)] hover:underline">
                  {UI_STRINGS.auth.goToRegister}
                </Link>
              </p>
            </div>
      </AuthLayout>
    );
  }
