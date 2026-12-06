import { Compass, Settings, User as UserIcon } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { GuestPromptDialog } from '../components/GuestPromptDialog';
import { PostCard } from '../components/PostCard';
import { UserAvatar } from '../components/UserAvatar';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Tabs, type TabOption } from '../components/ui/tabs';
import { useAuth } from '../context/AuthContext';
import { UI_STRINGS } from '../lib/constants';

type ProfileTab = 'posts' | 'collab';

const PROFILE_TABS: readonly TabOption<ProfileTab>[] = [
  { value: 'posts', label: UI_STRINGS.profile.postsTab },
  { value: 'collab', label: UI_STRINGS.profile.collabTab },
];

export function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, users, posts, toggleLike, logout } = useAuth();
  const [tab, setTab] = useState<ProfileTab>('posts');
  const [guestPromptOpen, setGuestPromptOpen] = useState(false);

  const profileUser = users.find((u) => u._id === id);

  if (!profileUser) {
    return (
      <EmptyState
        icon={<UserIcon />}
        title="Profil tidak ditemukan"
        description="Pengguna yang Anda cari tidak tersedia."
        actionLabel={UI_STRINGS.postDetail.back}
        onAction={() => navigate('/')}
      />
    );
  }

  const isOwner = user?._id === profileUser._id;
  const userPosts = posts.filter((p) => p.author._id === profileUser._id);
  const collabPosts = posts.filter((p) =>
    p.collaborators.some((c) => c._id === profileUser._id)
  );
  const displayedPosts = tab === 'posts' ? userPosts : collabPosts;

  const handleToggleLike = (postId: string) => {
    if (!user) {
      setGuestPromptOpen(true);
      return;
    }
    toggleLike(postId);
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="card-zzz flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <UserAvatar
            name={profileUser.name}
            avatarUrl={profileUser.avatarUrl}
            size="lg"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-[26px] font-bold text-[var(--text)]">
                {profileUser.name}
              </h1>
              {profileUser.prodi && (
                <Badge variant="alt">#{profileUser.prodi}</Badge>
              )}
              <Badge variant="soft">
                {profileUser.role === 'internal'
                  ? UI_STRINGS.profile.roleInternal
                  : UI_STRINGS.profile.roleExternal}
              </Badge>
            </div>
            {profileUser.bio && (
              <p className="mt-2 max-w-[540px] text-[15px] text-[var(--muted)]">
                {profileUser.bio}
              </p>
            )}
          </div>
        </div>

        {isOwner && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/profile/edit')}
            >
              <Settings className="h-4 w-4" />
              <span>{UI_STRINGS.profile.editProfile}</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                logout();
                navigate('/');
              }}
            >
              {UI_STRINGS.nav.logout}
            </Button>
          </div>
        )}
      </section>

      <Tabs
        options={PROFILE_TABS}
        value={tab}
        onChange={setTab}
        ariaLabel="Bagian profil"
      />

      {displayedPosts.length === 0 ? (
        <EmptyState
          icon={<Compass />}
          title={
            tab === 'posts'
              ? UI_STRINGS.profile.emptyPosts
              : UI_STRINGS.profile.emptyCollab
          }
          description={UI_STRINGS.home.subtitle}
        />
      ) : (
        <section className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
          {displayedPosts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              isLiked={user ? post.likes.includes(user._id) : false}
              onToggleLike={handleToggleLike}
            />
          ))}
        </section>
      )}

      <GuestPromptDialog
        open={guestPromptOpen}
        onClose={() => setGuestPromptOpen(false)}
      />
    </div>
  );
}

