import { ArrowRight, Hash, Mail, User as UserIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { useAuth } from '../context/AuthContext';
import { UI_STRINGS } from '../lib/constants';
import { isInternalEmail, registerSchema } from '../lib/validators';

export function Register() {
  const { registerAccount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [npm, setNpm] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const showNpm = isInternalEmail(email);

    const handleSubmit = async (e: FormEvent) => {
      e.preventDefault();
      setError('');
      const parsed = registerSchema.safeParse({
        name,
        email,
        npm: showNpm ? npm : undefined,
        password,
      });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Periksa kembali input Anda');
        return;
      }

          setSubmitting(true);
    try {
            await registerAccount({
              name: parsed.data.name,
              email: parsed.data.email,
              password: parsed.data.password,
              npm: showNpm ? parsed.data.npm : undefined,
    });
    navigate('/verify-otp', {
      state: {
        email: parsed.data.email,
        from,
      },
    });
  } catch (err) {
    setError(getApiErrorMessage(err, 'Registrasi gagal'));
  } finally {
    setSubmitting(false);
  }
};

return (
  <AuthLayout>
    <div className="rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow)] sm:p-8">
      <h1 className="font-heading text-[26px] font-bold text-[var(--text)]">
        {UI_STRINGS.auth.registerTitle}
      </h1>
      <p className="mt-2 text-[15px] text-[var(--muted)]">
        {UI_STRINGS.auth.registerSubtitle}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <Input
          id="register-name"
          type="text"
          label={UI_STRINGS.auth.nameLabel}
          placeholder={UI_STRINGS.auth.namePlaceholder}
          icon={<UserIcon className="h-4 w-4" />}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <Input
          id="register-email"
          type="email"
          label={UI_STRINGS.auth.emailLabel}
          placeholder={UI_STRINGS.auth.emailPlaceholder}
          icon={<Mail className="h-4 w-4" />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        {showNpm && (
          <Input
            id="register-npm"
            type="text"
            inputMode="numeric"
            maxLength={10}
            label={UI_STRINGS.auth.npmLabel}
            placeholder={UI_STRINGS.auth.npmPlaceholder}
            icon={<Hash className="h-4 w-4" />}
            value={npm}
            onChange={(e) => setNpm(e.target.value)}
            required
          />
        )}
        <Input
          id="register-password"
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
            <span>{UI_STRINGS.auth.registerBtn}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
      </form>

      <p className="mt-6 text-center text-[14px] text-[var(--muted)]">
        {UI_STRINGS.auth.hasAccount}{' '}
        <Link to="/login" state={{ from }} className="font-semibold text-[var(--hi)] hover:underline">
          {UI_STRINGS.auth.goToLogin}
        </Link>
      </p>
    </div>
    </AuthLayout >
  );
}
