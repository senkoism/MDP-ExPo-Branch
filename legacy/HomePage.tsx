import { Compass, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { GuestPromptDialog } from '../components/GuestPromptDialog';
import { PostCard } from '../components/PostCard';
import { TagChip } from '../components/TagChip';
import { Button } from '../components/ui/button';
import { Tabs, type TabOption } from '../components/ui/tabs';
import { useAuth } from '../context/AuthContext';
import { POST_TYPES, PRODI_TAGS, UI_STRINGS } from '../lib/constants';
import type { PostType } from '../types/post';
import type { ProdiTag } from '../types/user';

type TypeFilter = 'all' | PostType;

const TYPE_TABS: readonly TabOption<TypeFilter>[] = [
  { value: 'all', label: UI_STRINGS.home.allTypes },
  ...POST_TYPES,
];

export function HomePage() {
  const { user, posts, toggleLike } = useAuth();
  const navigate = useNavigate();

  const [selectedType, setSelectedType] = useState<TypeFilter>('all');
  const [selectedProdi, setSelectedProdi] = useState<ProdiTag | null>(null);
  const [visibleCount, setVisibleCount] = useState(6);
  const [guestPromptOpen, setGuestPromptOpen] = useState(false);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (selectedType !== 'all' && post.type !== selectedType) return false;
      if (selectedProdi) {
        const tagKey = selectedProdi.toLowerCase();
        const hasTag = post.tags.some((t) => t.toLowerCase() === tagKey);
        const authorMatch = post.author.prodi === selectedProdi;
        if (!hasTag && !authorMatch) return false;
      }
      return true;
    });
  }, [posts, selectedType, selectedProdi]);

  const visiblePosts = filteredPosts.slice(0, visibleCount);

  const handleToggleLike = (postId: string) => {
    if (!user) {
      setGuestPromptOpen(true);
      return;
    }
    toggleLike(postId);
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-[clamp(36px,6vw,60px)] font-extrabold text-[var(--text)]">
            {UI_STRINGS.home.title}
          </h1>
          <p className="mt-2 max-w-[600px] text-[16px] text-[var(--muted)]">
            {UI_STRINGS.home.subtitle}
          </p>
        </div>

        {user?.role === 'internal' && (
          <Button
            variant="accent"
            onClick={() => navigate('/post/new')}
            className="self-start sm:hidden"
          >
            <Plus className="h-4 w-4" />
            <span>{UI_STRINGS.nav.createPost}</span>
          </Button>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <Tabs
          options={TYPE_TABS}
          value={selectedType}
          onChange={setSelectedType}
          ariaLabel="Filter jenis karya"
        />

        <div className="flex flex-wrap items-center gap-2">
          <TagChip
            tag={UI_STRINGS.home.allProdi}
            selected={selectedProdi === null}
            onClick={() => setSelectedProdi(null)}
          />
          {PRODI_TAGS.map((prodi) => (
            <TagChip
              key={prodi}
              tag={prodi}
              selected={selectedProdi === prodi}
              onClick={() =>
                setSelectedProdi((prev) => (prev === prodi ? null : prodi))
              }
            />
          ))}
        </div>
      </section>

      {visiblePosts.length === 0 ? (
        <EmptyState
          icon={<Compass />}
          title={UI_STRINGS.home.emptyTitle}
          description={UI_STRINGS.home.emptyDescription}
          actionLabel={UI_STRINGS.home.resetFilter}
          onAction={() => {
            setSelectedType('all');
            setSelectedProdi(null);
          }}
        />
      ) : (
        <>
          <section className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
            {visiblePosts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                isLiked={user ? post.likes.includes(user._id) : false}
                onToggleLike={handleToggleLike}
              />
            ))}
          </section>

          {visibleCount < filteredPosts.length && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                onClick={() => setVisibleCount((prev) => prev + 6)}
              >
                {UI_STRINGS.home.loadMore}
              </Button>
            </div>
          )}
        </>
      )}

      <GuestPromptDialog
        open={guestPromptOpen}
        onClose={() => setGuestPromptOpen(false)}
      />
    </div>
  );
}

