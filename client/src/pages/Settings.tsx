import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { AvatarCropDialog } from '../components/AvatarCropDialog';
import { PageHeader } from '../components/PageHeader';
import { ThemeToggle } from '../components/ThemeToggle';
import { UserAvatar } from '../components/UserAvatar';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input, Textarea } from '../components/ui/input';
import { Tabs, type TabOption } from '../components/ui/tabs';
import { useToast } from '../components/ui/toast';
import { useAuth } from '../context/AuthContext';
import { LIMITS, UI_STRINGS } from '../lib/constants';
import { prodiFromNpm } from '../lib/prodi';
import { formatTag } from '../lib/utils';
import { settingsProfileSchema } from '../lib/validators';

type SettingsTab = 'profile' | 'account';

const SETTINGS_TABS: readonly TabOption<SettingsTab>[] = [
  { value: 'profile', label: UI_STRINGS.settings.tabProfile },
  { value: 'account', label: UI_STRINGS.settings.tabAccount },
];

export function Settings() {
  const { user, updateProfile, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<SettingsTab>('profile');
  const [name, setName] = useState(user?.name ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');
  const [avatarFile, setAvatarFile] = useState<File | undefined>(undefined);
  const [cropSourceUrl, setCropSourceUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (cropSourceUrl) {
        URL.revokeObjectURL(cropSourceUrl);
      }
    };
  }, [cropSourceUrl]);

  useEffect(() => {
    return () => {
      if (avatarUrl.startsWith('blob:')) {
        URL.revokeObjectURL(avatarUrl);
      }
    };
  }, [avatarUrl]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const derivedProdi = prodiFromNpm(user.npm);

  const handleAvatarFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (cropSourceUrl) {
      URL.revokeObjectURL(cropSourceUrl);
    }
    setCropSourceUrl(URL.createObjectURL(file));
  };

  const handleCropCancel = () => {
    if (cropSourceUrl) {
      URL.revokeObjectURL(cropSourceUrl);
    }
    setCropSourceUrl(null);
  };

  const handleCropApply = (croppedFile: File) => {
    if (cropSourceUrl) {
      URL.revokeObjectURL(cropSourceUrl);
    }
    setCropSourceUrl(null);
    if (avatarUrl.startsWith('blob:') && avatarUrl !== user.avatarUrl) {
      URL.revokeObjectURL(avatarUrl);
    }
    setAvatarFile(croppedFile);
    setAvatarUrl(URL.createObjectURL(croppedFile));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const parsed = settingsProfileSchema.safeParse({
      name,
      bio,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Periksa kembali input Anda');
      return;
    }

    setSubmitting(true);
    try {
      await updateProfile({
        name: parsed.data.name,
        bio: parsed.data.bio,
        avatarFile,
      });
      setAvatarFile(undefined);
      showToast(UI_STRINGS.settings.savedToast);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Gagal menyimpan profil'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
      <section className="mx-auto min-h-[calc(100dvh-56px)] max-w-[600px] -mx-5 min-[720px]:mx-auto min-[720px]:min-h-dvh min-[720px]:border-x min-[720px]:border-[var(--line)]">
        <PageHeader
          title={UI_STRINGS.settings.title}
          action={
            <div className="min-[720px]:hidden">
              <ThemeToggle />
            </div>
          }
        >
          <Tabs
            options={SETTINGS_TABS}
            value={tab}
            onChange={setTab}
            ariaLabel={UI_STRINGS.settings.title}
          />
        </PageHeader>

        <div className="p-5">
          {tab === 'profile' ? (
            <form onSubmit={handleSave} className="flex flex-col gap-4">
              {/* Avatar upload + URL */}
              <div className="flex flex-col gap-2">
                <span className="text-[14px] font-medium text-[var(--text)]">
                  {UI_STRINGS.settings.avatarLabel}
                </span>
                <div className="flex items-center gap-4">
                  <UserAvatar name={name || user.name} avatarUrl={avatarUrl || undefined} size="lg" />
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarFile}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileRef.current?.click()}
                  >
                    {UI_STRINGS.settings.avatarUploadBtn}
                  </Button>
                </div>
              </div>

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

              {/* Prodi: read-only for internal users, omitted for external */}
              {user.role === 'internal' && (
                <div className="flex flex-col gap-1.5 rounded-[12px] border border-[var(--line)] bg-[var(--surface)] p-3.5">
                  <span className="text-[14px] font-medium text-[var(--text)]">
                    {UI_STRINGS.settings.prodiLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge variant="soft">
                      {derivedProdi ? formatTag(derivedProdi) : UI_STRINGS.settings.prodiEmpty}
                    </Badge>
                  </div>
                  <p className="text-[13px] text-[var(--muted)]">
                    {UI_STRINGS.settings.prodiHint}
                  </p>
                </div>
              )}

              {error && (
                <p role="alert" className="text-[14px] font-medium text-[var(--text)]">
                  {error}
                </p>
              )}

              <div className="flex justify-end pt-2">
                  <Button type="submit" variant="primary" disabled={submitting}>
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

                {user.role === 'internal' && user.npm && (
                  <>
                    <p className="mt-4 text-[13px] font-medium text-[var(--muted)]">
                      {UI_STRINGS.settings.npmLabel}
                    </p>
                    <p className="mt-0.5 text-[16px] font-semibold text-[var(--text)]">
                      {user.npm}
                    </p>
                  </>
                )}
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
        <AvatarCropDialog
        open={cropSourceUrl !== null}
        imageSrc={cropSourceUrl}
        onCancel={handleCropCancel}
        onApply={handleCropApply}
      />
    </section >
    );
}
