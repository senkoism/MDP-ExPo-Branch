import { AlertCircle, Compass } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { FeedPost, FeedPostSkeleton } from '../components/FeedPost';
import { LoginPrompt } from '../components/LoginPrompt';
import { TagChip } from '../components/TagChip';
import { Button } from '../components/ui/button';
import { useToast } from '../components/ui/toast';
import { useAuth } from '../context/AuthContext';
import { PRODI_TAGS, UI_STRINGS } from '../lib/constants';
import { STRINGS } from '../lib/strings';
import type { ProdiTag, ViewerRole } from '../types/post';

const PAGE_LIMIT = 12;

export interface HomeProps {
  viewer?: ViewerRole;
}

export function Home({ viewer: viewerProp }: HomeProps) {
  const {
    user,
    posts,
    toggleLike,
    toggleSave,
    incrementShare,
  } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const viewer: ViewerRole = viewerProp ?? (user ? user.role : 'guest');

  const [selectedProdi, setSelectedProdi] = useState<ProdiTag | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_LIMIT);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const [isLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  const filteredPosts = useMemo(() => {
    const sorted = [...posts].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    if (!selectedProdi) return sorted;
    const tagKey = selectedProdi.toLowerCase();
    return sorted.filter(
      (post) =>
        post.tags.some((t) => t.toLowerCase() === tagKey) ||
        post.author.prodi === selectedProdi
    );
  }, [posts, selectedProdi]);

  const visiblePosts = filteredPosts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredPosts.length;

  const requireAuthOr = (action: () => void) => {
    if (viewer === 'guest') {
      setLoginPromptOpen(true);
      return;
    }
    action();
  };

  const handleShare = (postId: string) => {
    requireAuthOr(async () => {
      const shareUrl = `${window.location.origin}/post/${postId}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        incrementShare(postId);
        showToast(STRINGS.postCard.linkCopied);
      } catch {
        incrementShare(postId);
        showToast(STRINGS.postCard.copyFailed);
      }
    });
  };

  const handleSave = (postId: string) => {
    requireAuthOr(() => {
      const wasSaved = user ? user.savedPosts.includes(postId) : false;
      toggleSave(postId);
      showToast(wasSaved ? STRINGS.postCard.unsavedToast : STRINGS.postCard.savedToast);
    });
  };

  const handleComment = (postId: string) => {
    requireAuthOr(() => {
      navigate(`/post/${postId}`);
    });
  };

  const handleLoadMore = () => {
    setLoadingMore(true);
    window.setTimeout(() => {
      setVisibleCount((prev) => prev + PAGE_LIMIT);
      setLoadingMore(false);
    }, 150);
  };

  return (
    <div className="-mx-5 -mt-6 w-[calc(100%+40px)] min-h-[calc(100dvh-64px)] pb-[calc(96px+env(safe-area-inset-bottom))] sm:mx-auto sm:w-full sm:max-w-[600px] sm:border-x sm:border-line min-[720px]:pb-12">
      {/* Sticky feed header */}
      <header className="sticky top-0 z-30 border-b border-line bg-bg px-4 pt-[calc(12px+env(safe-area-inset-top))] pb-3 min-[720px]:top-16 min-[720px]:pt-3">
        <h1 className="font-heading text-[20px] font-bold text-text">
          {UI_STRINGS.home.title}
        </h1>
        <div
          role="group"
          aria-label="Filter program studi"
          className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-0.5"
        >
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
      </header>

      {/* Feed body */}
      {hasError ? (
        <div className="p-4">
          <EmptyState
            icon={<AlertCircle />}
            title={UI_STRINGS.home.errorTitle}
            description={UI_STRINGS.home.errorDescription}
            actionLabel={UI_STRINGS.home.retry}
            onAction={() => setHasError(false)}
          />
        </div>
      ) : isLoading ? (
        <section aria-busy="true">
          {['s1', 's2', 's3', 's4', 's5'].map((id) => (
            <FeedPostSkeleton key={id} />
          ))}
        </section>
      ) : visiblePosts.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<Compass />}
            title={UI_STRINGS.home.emptyTitle}
            description={
              selectedProdi
                ? UI_STRINGS.home.emptyProdiDescription(selectedProdi)
                : UI_STRINGS.home.emptyDescription
            }
            actionLabel={selectedProdi ? UI_STRINGS.home.resetFilter : undefined}
            onAction={selectedProdi ? () => setSelectedProdi(null) : undefined}
          />
        </div>
      ) : (
        <>
          <section aria-label={UI_STRINGS.home.title}>
            {visiblePosts.map((post) => (
              <FeedPost
                key={post._id}
                post={post}
                isLiked={user ? post.likes.includes(user._id) : false}
                isSaved={user ? user.savedPosts.includes(post._id) : false}
                onToggleLike={(id) => requireAuthOr(() => toggleLike(id))}
                onToggleSave={handleSave}
                onShare={handleShare}
                onComment={handleComment}
              />
            ))}
          </section>

          {hasMore && (
            <div className="flex justify-center px-4 py-6">
              <Button
                variant="outline"
                disabled={loadingMore}
                onClick={handleLoadMore}
              >
                {loadingMore ? UI_STRINGS.home.loadingMore : UI_STRINGS.home.loadMore}
              </Button>
            </div>
          )}
        </>
      )}

      <LoginPrompt
        open={loginPromptOpen}
        onClose={() => setLoginPromptOpen(false)}
      />
    </div>
  );
}
