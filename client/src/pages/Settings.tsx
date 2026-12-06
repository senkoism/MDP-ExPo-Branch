import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ThemeToggle } from '../components/ThemeToggle';
import { Button } from '../components/ui/button';
import { Input, Select, Textarea } from '../components/ui/input';
import { Tabs, type TabOption } from '../components/ui/tabs';
import { useToast } from '../components/ui/toast';
import { useAuth } from '../context/AuthContext';
import { LIMITS, PRODI_TAGS, UI_STRINGS } from '../lib/constants';
import { settingsProfileSchema } from '../lib/validators';
import type { ProdiTag } from '../types/post';

type SettingsTab = 'profile' | 'account';

const SETTINGS_TABS: readonly TabOption<SettingsTab>[] = [
  { value: 'profile', label: UI_STRINGS.settings.tabProfile },
  { value: 'account', label: UI_STRINGS.settings.tabAccount },
];

export function Settings() {
  const { user, updateProfile, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<SettingsTab>('profile');
  const [name, setName] = useState(user?.name ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [prodi, setProdi] = useState<string>(user?.prodi ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');
  const [error, setError] = useState('');

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const parsed = settingsProfileSchema.safeParse({
      name,
      bio,
      prodi: user.role === 'internal' && prodi ? (prodi as ProdiTag) : undefined,
      avatarUrl: avatarUrl.trim() || undefined,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Periksa kembali input Anda');
      return;
    }

    updateProfile({
      name: parsed.data.name,
      bio: parsed.data.bio,
      prodi: parsed.data.prodi,
      avatarUrl: parsed.data.avatarUrl,
    });
    showToast(UI_STRINGS.settings.savedToast);
  };

  return (
    <section className="mx-auto min-h-[calc(100dvh-56px)] max-w-[600px] -mx-5 min-[720px]:mx-auto min-[720px]:min-h-dvh min-[720px]:border-x min-[720px]:border-[var(--line)]">
      {/* Sticky title bar */}
      <header className="sticky top-[56px] z-20 border-b border-[var(--line)] bg-[var(--bg)] px-5 py-3 min-[720px]:top-0">
        <div className="flex items-center justify-between">
          <h1 className="font-heading text-[20px] font-bold text-[var(--text)]">
            {UI_STRINGS.settings.title}
          </h1>
          <div className="min-[720px]:hidden">
            <ThemeToggle />
          </div>
        </div>
        <div className="mt-3">
          <Tabs
            options={SETTINGS_TABS}
            value={tab}
            onChange={setTab}
            ariaLabel={UI_STRINGS.settings.title}
          />
        </div>
      </header>

      <div className="p-5">
        {tab === 'profile' ? (
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <Input
              id="settings-avatar"
              type="url"
              label={UI_STRINGS.settings.avatarLabel}
              placeholder="https://..."
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
            />

            <Input
              id="settings-name"
              label={UI_STRINGS.settings.nameLabel}
              maxLength={LIMITS.nameMax}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <Textarea
              id="settings-bio"
              label={UI_STRINGS.settings.bioLabel}
              placeholder={UI_STRINGS.settings.bioPlaceholder}
              maxLength={LIMITS.bioMax}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />

            {user.role === 'internal' && (
              <Select
                id="settings-prodi"
                label={UI_STRINGS.settings.prodiLabel}
                value={prodi}
                onChange={(e) => setProdi(e.target.value)}
              >
                <option value="">-</option>
                {PRODI_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    #{tag}
                  </option>
                ))}
              </Select>
            )}

            {error && (
              <p role="alert" className="text-[14px] font-medium text-[var(--text)]">
                {error}
              </p>
            )}

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary">
                {UI_STRINGS.settings.saveBtn}
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-4">
              <p className="text-[13px] font-medium text-[var(--muted)]">
                {UI_STRINGS.settings.emailLabel}
              </p>
              <p className="mt-0.5 text-[16px] font-semibold text-[var(--text)]">
                {user.email}
              </p>

              <p className="mt-4 text-[13px] font-medium text-[var(--muted)]">
                {UI_STRINGS.settings.roleLabel}
              </p>
              <p className="mt-0.5 text-[16px] font-semibold text-[var(--text)]">
                {user.role === 'internal'
                  ? UI_STRINGS.settings.roleInternal
                  : UI_STRINGS.settings.roleExternal}
              </p>
            </div>

            <div>
              <Button
                variant="outline"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
              >
                {UI_STRINGS.settings.logoutBtn}
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

