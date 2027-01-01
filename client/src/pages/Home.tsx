import {
  AlertCircle,
  Compass,
  FileText,
  Image,
  Link as LinkIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CommentSheet } from '../components/CommentSheet';
import { EmptyState } from '../components/EmptyState';
import { LeftRail } from '../components/LeftRail';
import { LoginPrompt, type LoginPromptAction } from '../components/LoginPrompt';
import { PostItem, PostItemSkeleton } from '../components/PostItem';
import { RightRail } from '../components/RightRail';
import { TagChip } from '../components/TagChip';
import { UserAvatar } from '../components/UserAvatar';
import { Button } from '../components/ui/button';
import { useToast } from '../components/ui/toast';
import { useAuth } from '../context/AuthContext';
import { LIMITS, PRODI_TAGS, UI_STRINGS } from '../lib/constants';
import type { ProdiTag } from '../types/post';

export function Home() {
  const {
    user,
    viewRole,
    getUserById,
    posts,
    postsLoading,
    postsError,
    reloadPosts,
    openCreateComposer,
    openEditComposer,
    toggleLike,
    toggleSave,
    incrementShare,
    deletePost,
    pinPost,
    unpinPost,
  } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [selectedProdi, setSelectedProdi] = useState<ProdiTag | null>(null);
  const [visibleCount, setVisibleCount] = useState<number>(LIMITS.pageSize);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const [promptAction, setPromptAction] = useState<LoginPromptAction>('detail');
  const [promptAuthor, setPromptAuthor] = useState<string | undefined>(undefined);
  const [commentSheetPostId, setCommentSheetPostId] = useState<string | null>(null);

  const filteredPosts = useMemo(() => {
    const sorted = [...posts].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    if (!selectedProdi) return sorted;
    const key = selectedProdi.toLowerCase();
    return sorted.filter(
      (p) =>
        p.tags.some((t) => t.toLowerCase() === key) ||
        getUserById(p.authorId)?.prodi === selectedProdi
    );
  }, [posts, selectedProdi, getUserById]);

  const visiblePosts = filteredPosts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredPosts.length;

  const requireAuthOr = (
    action: LoginPromptAction,
    authorId: string,
    fn: () => void
  ) => {
    if (viewRole === 'guest') {
      setPromptAction(action);
      setPromptAuthor(getUserById(authorId)?.name);
      setLoginPromptOpen(true);
      return;
    }
    fn();
  };

  const handleShare = (postId: string, authorId: string) => {
    requireAuthOr('share', authorId, async () => {
      const url = `${window.location.origin}/post/${postId}`;
      try {
        await navigator.clipboard.writeText(url);
        incrementShare(postId);
        showToast(UI_STRINGS.post.linkCopied);
      } catch {
        incrementShare(postId);
        showToast(UI_STRINGS.post.copyFailed);
      }
    });
  };

  const handleSave = (postId: string, authorId: string) => {
    requireAuthOr('save', authorId, () => {
      const target = posts.find((p) => p._id === postId);
      toggleSave(postId);
      showToast(target?.savedByMe ? UI_STRINGS.post.unsavedToast : UI_STRINGS.post.savedToast);
    });
  };

  return (
    <div className="mx-auto max-w-[1200px]">
      <div className="shell-cols shell-cols--with-both">
        <div className="shell-left-rail">
          <LeftRail />
        </div>

        <section
          aria-label={UI_STRINGS.home.title}
          className="min-h-[calc(100dvh-56px)] min-[720px]:min-h-dvh min-[720px]:border-x min-[720px]:border-[var(--line)] -mx-5 min-[720px]:mx-0"
        >
          {/* Composer trigger (internal only) */}
          {viewRole === 'internal' && user && (
            <div className="flex items-center gap-3 border-b border-[var(--line)] px-5 py-3.5">
              <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="md" />
              <button
                type="button"
                onClick={openCreateComposer}
                className="flex h-[46px] flex-1 items-center gap-3 rounded-full border-[1.5px] border-[var(--line)] bg-[var(--surface)] px-4 text-left text-[15px] text-[var(--muted)] transition-colors duration-150 hover:border-[var(--hi)] cursor-pointer"
              >
                <span className="truncate">{UI_STRINGS.home.composerPlaceholder}</span>
                <span className="ml-auto flex items-center gap-2.5 text-[var(--muted)]" aria-hidden="true">
                  <Image className="h-4 w-4" />
                  <FileText className="h-4 w-4" />
                  <LinkIcon className="h-4 w-4" />
                </span>
              </button>
            </div>
          )}

          {/* Prodi chips */}
          <div className="relative border-b border-[var(--line)]">
            <div className="flex items-center gap-2 overflow-x-auto px-5 py-3 pr-10">
              <TagChip
                tag={UI_STRINGS.home.allProdi}
                raw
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
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[var(--bg)] to-transparent"
            />
          </div>

          {/* Feed states */}
          {
            postsError ? (
              <div className="p-5" >
                <EmptyState
                  icon={<AlertCircle />}
                  title={UI_STRINGS.home.errorTitle}
                  description={UI_STRINGS.home.errorDescription}
                  actionLabel={UI_STRINGS.home.retry}
                  onAction={() => void reloadPosts()}
                />
              </div>
            ) : postsLoading ? (
              <div aria-busy="true">
                {['s1', 's2', 's3', 's4', 's5'].map((id) => (
                  <PostItemSkeleton key={id} />
                ))}
              </div>
            ) : visiblePosts.length === 0 ? (
              <div className="p-5">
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
                <div>
                  {visiblePosts.map((post) => (
                    <PostItem
                      key={post._id}
                      post={post}
                      isOwner={user?._id === post.authorId}
                      isInternalViewer={viewRole === 'internal'}
                      isPinned={user?.pinnedPost === post._id}
                      hasExistingPin={Boolean(user?.pinnedPost)}
                      onToggleLike={(id) => requireAuthOr('like', post.authorId, () => toggleLike(id))}
                      onToggleSave={(id) => handleSave(id, post.authorId)}
                      onShare={(id) => handleShare(id, post.authorId)}
                      onComment={(id) =>
                        requireAuthOr('comment', post.authorId, () => {
                          if (window.matchMedia('(max-width: 719px)').matches) {
                            setCommentSheetPostId(id);
                          } else {
                            navigate(`/post/${id}`);
                          }
                        })
                      }
                      onGuestDetail={
                        viewRole === 'guest'
                          ? (authorName) => {
                            setPromptAction('detail');
                            setPromptAuthor(authorName);
                            setLoginPromptOpen(true);
                          }
                          : undefined
                      }
                      onGuestReport={
                        viewRole === 'guest'
                          ? (authorName) => {
                            setPromptAction('report');
                            setPromptAuthor(authorName);
                            setLoginPromptOpen(true);
                          }
                          : undefined
                      }
                      onEdit={openEditComposer}
                      onDelete={(id) => {
                        deletePost(id);
                        showToast(UI_STRINGS.post.deletedToast);
                      }}
                      onPin={(id) => {
                        pinPost(id);
                        showToast(UI_STRINGS.post.pinnedToast);
                      }}
                      onUnpin={() => {
                        unpinPost();
                        showToast(UI_STRINGS.post.unpinnedToast);
                      }}
                    />
                  ))}
                </div>

                {hasMore && (
                  <div className="flex justify-center p-6">
                    <Button
                      variant="outline"
                      onClick={() => setVisibleCount((prev) => prev + LIMITS.pageSize)}
                    >
                      {UI_STRINGS.home.loadMore}
                    </Button>
                  </div>
                )}
              </>
            )}
        </section>

        <div className="shell-right-rail">
          <RightRail />
        </div>
      </div >

      <LoginPrompt
        open={loginPromptOpen}
        action={promptAction}
        authorName={promptAuthor}
        onClose={() => setLoginPromptOpen(false)}
      />

      <CommentSheet
        open={Boolean(commentSheetPostId)}
        postId={commentSheetPostId}
        onClose={() => setCommentSheetPostId(null)}
        onCommentCountChange={() => void reloadPosts()}
        onRequireLogin={() => {
          setCommentSheetPostId(null);
          setPromptAction('comment');
          setLoginPromptOpen(true);
        }}
      />
    </div >
  );
}
