import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Heart,
  MessageCircle,
  Share2,
  Star,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { mapApiComment, mapApiPost } from '../api/mappers';
import {
  createCommentApi,
  deleteCommentApi,
  getPostByIdApi,
  getPostRepoApi,
  listCommentsApi,
} from '../api/posts';
import { ActionButton } from '../components/ActionButton';
import { CommentList } from '../components/CommentList';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { LinkCard } from '../components/LinkCard';
import { LoginPrompt, type LoginPromptAction } from '../components/LoginPrompt';
import { PageHeader } from '../components/PageHeader';
import { PostItemSkeleton, PostTypeIcon } from '../components/PostItem';
import { ReportDialog } from '../components/ReportDialog';
import { RightRail } from '../components/RightRail';
import { UserAvatar } from '../components/UserAvatar';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/input';
import { useToast } from '../components/ui/toast';
import { useAuth } from '../context/AuthContext';
import { LIMITS, POST_TYPE_LABELS, UI_STRINGS } from '../lib/constants';
import { formatFullDate } from '../lib/time';
import { formatTag } from '../lib/utils';
import { isGitHubRepoUrl } from '../lib/validators';
import type { Comment } from '../types/comment';
import type { GitHubRepoInfo, Post } from '../types/post';
import type { User } from '../types/user';

function useIsDesktopModal(): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 940px)').matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 940px)');
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return matches;
}

export function PostDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    user,
    viewRole,
    getUserById,
    upsertPeople,
    posts,
    openEditComposer,
    toggleLike,
    toggleSave,
    incrementShare,
    deletePost,
    pinPost,
    unpinPost,
  } = useAuth();

  const isDesktopModal = useIsDesktopModal();

  const [fetchedPost, setFetchedPost] = useState<Post | null>(null);
  const [postLoading, setPostLoading] = useState(true);
  const [postComments, setPostComments] = useState<Comment[]>([]);
  const [repoInfo, setRepoInfo] = useState<GitHubRepoInfo | undefined>(undefined);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [replyTarget, setReplyTarget] = useState<Comment | null>(null);
  const [expandedParents, setExpandedParents] = useState<Set<string>>(() => new Set());
  const [visibleComments, setVisibleComments] = useState<number>(LIMITS.pageSize);
  const [mediaIdx, setMediaIdx] = useState(0);
  const [loginPrompt, setLoginPrompt] = useState<{
    action: LoginPromptAction;
    authorName?: string;
  } | null>(null);
  const [deleteCommentId, setDeleteCommentId] = useState<string | null>(null);
  const [postMenuOpen, setPostMenuOpen] = useState(false);
  const [deletePostOpen, setDeletePostOpen] = useState(false);
  const [pinPostOpen, setPinPostOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const postMenuRef = useRef<HTMLDivElement>(null);
  const desktopInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!postMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (postMenuRef.current && !postMenuRef.current.contains(e.target as Node)) {
        setPostMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPostMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [postMenuOpen]);

  const loadDetail = useCallback(async () => {
    if (!id) {
      setPostLoading(false);
      return;
    }
    setPostLoading(true);
    try {
      const [rawPost, rawComments] = await Promise.all([
        getPostByIdApi(id),
        listCommentsApi(id, { page: 1, limit: 50 }),
      ]);
      const { post: mappedPost, people } = mapApiPost(rawPost);
      const mappedComments: Comment[] = [];
      for (const rawComment of rawComments.items) {
        const { comment, people: commentPeople } = mapApiComment(rawComment);
        mappedComments.push(comment);
        people.push(...commentPeople);
      }
      upsertPeople(people);
      setFetchedPost(mappedPost);
      setPostComments(mappedComments);
      setMediaIdx(0);
      setReplyTarget(null);
      setExpandedParents(new Set());

      if (mappedPost.links.some((url) => isGitHubRepoUrl(url))) {
        try {
          const info = await getPostRepoApi(id);
          setRepoInfo(info);
        } catch {
          setRepoInfo(undefined);
        }
      } else {
        setRepoInfo(undefined);
      }
    } catch {
      setFetchedPost(null);
    } finally {
      setPostLoading(false);
    }
  }, [id, upsertPeople]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const post = posts.find((p) => p._id === id) ?? fetchedPost;

  if (postLoading && !post) {
    return (
      <div className="mx-auto max-w-[1200px]">
        <div className="shell-cols shell-cols--with-right">
          <section className="min-h-[calc(100dvh-56px)] min-[720px]:min-h-dvh min-[720px]:border-x min-[720px]:border-[var(--line)] -mx-5 min-[720px]:mx-0">
            <PageHeader title={UI_STRINGS.postDetail.headerTitle} onBack={() => navigate(-1)} />
            <PostItemSkeleton />
          </section>
          <div className="shell-right-rail">
            <RightRail />
          </div>
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="mx-auto max-w-[600px] py-8">
        <EmptyState
          icon={<MessageCircle />}
          title={UI_STRINGS.postDetail.notFoundTitle}
          description={UI_STRINGS.postDetail.notFoundDesc}
          actionLabel={UI_STRINGS.common.back}
          onAction={() => navigate('/')}
        />
      </div>
    );
  }

  const author = getUserById(post.authorId);
  const authorName = author?.name ?? UI_STRINGS.common.guestName;
  const collaborators = post.collaboratorIds
    .map((cid) => getUserById(cid))
    .filter((u): u is User => Boolean(u));

  const shownComments = postComments.slice(0, visibleComments);
  const images = post.media.filter((m) => m.resourceType === 'image');
  const video = post.media.find((m) => m.resourceType === 'video');
  const paper = post.media.find((m) => m.resourceType === 'raw');
  const firstGitHubRepoUrl = post.links.find((url) => isGitHubRepoUrl(url));
  const totalCommentCount = postComments.reduce((sum, c) => sum + 1 + c.replies.length, 0);
  const displayCommentCount = Math.max(post.commentCount, totalCommentCount);

  const requireAuthOr = (actionType: LoginPromptAction, action: () => void) => {
    if (viewRole === 'guest') {
      setLoginPrompt({ action: actionType, authorName });
      return;
    }
    action();
  };

  const handleShare = () => {
    requireAuthOr('share', async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        await incrementShare(post._id);
        setFetchedPost((prev) => (prev ? { ...prev, shareCount: prev.shareCount + 1 } : prev));
        showToast(UI_STRINGS.post.linkCopied);
      } catch {
        await incrementShare(post._id);
        setFetchedPost((prev) => (prev ? { ...prev, shareCount: prev.shareCount + 1 } : prev));
        showToast(UI_STRINGS.post.copyFailed);
      }
    });
  };

  const handleSave = () => {
    requireAuthOr('save', async () => {
      const nextSaved = !post.savedByMe;
      await toggleSave(post._id);
      setFetchedPost((prev) => (prev ? { ...prev, savedByMe: nextSaved } : prev));
      showToast(nextSaved ? UI_STRINGS.post.savedToast : UI_STRINGS.post.unsavedToast);
    });
  };

  const handleLike = () => {
    requireAuthOr('like', async () => {
      const nextLiked = !post.likedByMe;
      await toggleLike(post._id);
      setFetchedPost((prev) =>
        prev
          ? {
            ...prev,
            likedByMe: nextLiked,
            likeCount: Math.max(0, prev.likeCount + (nextLiked ? 1 : -1)),
          }
          : prev
      );
    });
  };

  const focusCommentInput = () => {
    if (isDesktopModal) {
      desktopInputRef.current?.focus();
    } else {
      document.getElementById('detail-comment-input')?.focus();
    }
  };

  const handleReplyClick = (comment: Comment) => {
    requireAuthOr('comment', () => {
      setReplyTarget(comment);
      setTimeout(focusCommentInput, 0);
    });
  };

  const handleCommentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const text = commentText.trim();
    if (!text || submittingComment) return;
    requireAuthOr('comment', async () => {
      setSubmittingComment(true);
      try {
        const rawComment = await createCommentApi(post._id, text, replyTarget?._id);
        const { comment, people } = mapApiComment(rawComment);
        upsertPeople(people);

        if (comment.parentId) {
          const parentId = comment.parentId;
          setPostComments((prev) =>
            prev.map((c) =>
              c._id === parentId ? { ...c, replies: [...c.replies, comment] } : c
            )
          );
          setExpandedParents((prev) => new Set(prev).add(parentId));
        } else {
          setPostComments((prev) => [comment, ...prev]);
        }

        setFetchedPost((prev) =>
          prev ? { ...prev, commentCount: prev.commentCount + 1 } : prev
        );
        setCommentText('');
        setReplyTarget(null);
      } catch {
        showToast(UI_STRINGS.common.errorGeneric);
      } finally {
        setSubmittingComment(false);
      }
    });
  };

  const handleDeleteCommentConfirm = async () => {
    if (!deleteCommentId) return;
    const targetId = deleteCommentId;
    setDeleteCommentId(null);

    try {
      await deleteCommentApi(targetId);
      let removedCount = 1;
      setPostComments((prev) => {
        const topMatch = prev.find((c) => c._id === targetId);
        if (topMatch) {
          removedCount = 1 + topMatch.replies.length;
          return prev.filter((c) => c._id !== targetId);
        }
        return prev.map((c) => ({
          ...c,
          replies: c.replies.filter((r) => r._id !== targetId),
        }));
      });
      if (replyTarget && (replyTarget._id === targetId || replyTarget.parentId === targetId)) {
        setReplyTarget(null);
      }
      setFetchedPost((prev) =>
        prev
          ? { ...prev, commentCount: Math.max(0, prev.commentCount - removedCount) }
          : prev
      );
    } catch {
      showToast(UI_STRINGS.common.errorGeneric);
    }
  };

  const replyTargetName = replyTarget
    ? (getUserById(replyTarget.authorId)?.name ?? UI_STRINGS.common.guestName)
    : '';

  const renderPostMenu = () => (
    <div ref={postMenuRef} className="relative ml-auto">
      <button
        type="button"
        aria-label={UI_STRINGS.post.menuLabel}
        aria-expanded={postMenuOpen}
        onClick={() => setPostMenuOpen((prev) => !prev)}
        className="grid h-11 w-11 place-items-center rounded-[12px] text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--text)] cursor-pointer"
      >
        <Ellipsis className="h-4 w-4" />
      </button>

      {postMenuOpen && (
        <div
          role="menu"
          className="absolute right-0 top-11 z-20 flex min-w-[168px] flex-col gap-0 rounded-[12px] border border-[var(--line)] bg-[var(--surface)] p-1 shadow-[var(--shadow)]"
        >
          {user?._id === post.authorId ? (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setPostMenuOpen(false);
                  openEditComposer(post);
                }}
                className="flex w-full items-center rounded-[8px] px-3 py-2 text-left text-[14px] font-medium text-[var(--text)] hover:bg-[var(--soft)] cursor-pointer"
              >
                {UI_STRINGS.post.edit}
              </button>
              {viewRole === 'internal' && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setPostMenuOpen(false);
                    if (user?.pinnedPost === post._id) {
                      void unpinPost(post._id).then(() =>
                        showToast(UI_STRINGS.post.unpinnedToast)
                      );
                      return;
                    }
                    if (user?.pinnedPost) {
                      setPinPostOpen(true);
                      return;
                    }
                    void pinPost(post._id).then(() =>
                      showToast(UI_STRINGS.post.pinnedToast)
                    );
                  }}
                  className="flex w-full items-center rounded-[8px] px-3 py-2 text-left text-[14px] font-medium text-[var(--text)] hover:bg-[var(--soft)] cursor-pointer"
                >
                  {user?.pinnedPost === post._id ? UI_STRINGS.post.unpin : UI_STRINGS.post.pin}
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setPostMenuOpen(false);
                  setDeletePostOpen(true);
                }}
                className="flex w-full items-center rounded-[8px] px-3 py-2 text-left text-[14px] font-medium text-[var(--text)] hover:bg-[var(--soft)] cursor-pointer"
              >
                {UI_STRINGS.post.delete}
              </button>
            </>
          ) : (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setPostMenuOpen(false);
                requireAuthOr('report', () => setReportOpen(true));
              }}
              className="flex w-full items-center rounded-[8px] px-3 py-2 text-left text-[14px] font-medium text-[var(--text)] hover:bg-[var(--soft)] cursor-pointer"
            >
              {UI_STRINGS.post.report}
            </button>
          )}
        </div>
      )}
    </div>
  );

  const renderPostMetaAndLinks = (compact = false) => (
    <>
      <h2
        className={
          compact
            ? 'font-heading text-[20px] font-bold leading-tight text-[var(--text)]'
            : 'mt-3 font-heading text-[24px] font-bold leading-tight text-[var(--text)]'
        }
      >
        {post.title}
      </h2>

      <p className="mt-2 whitespace-pre-wrap text-[15px] leading-[1.55] text-[var(--text)]">
        {post.description}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Badge variant="alt" icon={<PostTypeIcon type={post.type} />}>
          {POST_TYPE_LABELS[post.type]}
        </Badge>
        {post.tags.map((tag) => (
          <Link key={tag} to={`/explore?tags=${encodeURIComponent(tag)}`} className="rounded-full">
            <Badge variant="soft">{formatTag(tag)}</Badge>
          </Link>
        ))}
      </div>

      {post.links.length > 0 && (
        <div className="mt-3 space-y-2">
          {post.links.map((url) => (
            <LinkCard key={url} url={url} />
          ))}
        </div>
      )}

      {collaborators.length > 0 && (
        <div className="mt-4">
          <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--muted)]">
            {UI_STRINGS.postDetail.collaborators}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {collaborators.map((collab) => (
              <Link
                key={collab._id}
                to={`/profile/${collab._id}`}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] py-1 pl-1 pr-3 text-[14px] font-semibold text-[var(--text)] hover:bg-[var(--soft)]"
              >
                <UserAvatar name={collab.name} avatarUrl={collab.avatarUrl} size="sm" />
                <span>{collab.name}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {firstGitHubRepoUrl && (
        <div className="mt-4 rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-4">
          <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--muted)]">
            {UI_STRINGS.postDetail.githubRepo}
          </p>
          {repoInfo ? (
            <div className="mt-2 space-y-1.5">
              <p className="font-semibold text-[var(--text)]">{repoInfo.fullName}</p>
              {repoInfo.description && (
                <p className="text-[14px] text-[var(--muted)]">{repoInfo.description}</p>
              )}
              <div className="flex flex-wrap items-center gap-3 text-[13px] text-[var(--muted)]">
                {repoInfo.language && <Badge variant="soft">{repoInfo.language}</Badge>}
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3.5 w-3.5" /> {repoInfo.stars}
                </span>
                <span>Forks: {repoInfo.forks}</span>
              </div>
            </div>
          ) : (
            <p className="mt-1 text-[14px] text-[var(--muted)]">
              {UI_STRINGS.postDetail.repoUnavailable}
            </p>
          )}
        </div>
      )}
    </>
  );

  const renderActionRow = () => (
    <div className="flex items-center gap-1">
      <ActionButton
        variant="bare"
        icon={<MessageCircle />}
        label={UI_STRINGS.postDetail.commentActionAria}
        count={displayCommentCount}
        onClick={() => requireAuthOr('comment', focusCommentInput)}
      />
      <ActionButton
        variant="bare"
        icon={<Heart />}
        label={UI_STRINGS.postDetail.likeActionAria}
        count={post.likeCount}
        pressed={post.likedByMe}
        onClick={handleLike}
      />
      <ActionButton
        variant="bare"
        icon={<Share2 />}
        label={UI_STRINGS.postDetail.shareActionAria}
        count={post.shareCount}
        onClick={handleShare}
      />
      <ActionButton
        variant="bare"
        icon={<Bookmark />}
        label={UI_STRINGS.postDetail.saveActionAria}
        pressed={post.savedByMe}
        onClick={handleSave}
        className="ml-auto"
      />
    </div>
  );

  const renderDialogs = () => (
    <>
      <LoginPrompt
        open={Boolean(loginPrompt)}
        action={loginPrompt?.action}
        authorName={loginPrompt?.authorName}
        onClose={() => setLoginPrompt(null)}
      />

      <ConfirmDialog
        open={deleteCommentId !== null}
        title={UI_STRINGS.postDetail.deleteCommentTitle}
        description={UI_STRINGS.postDetail.deleteCommentDesc}
        onNo={() => setDeleteCommentId(null)}
        onYes={handleDeleteCommentConfirm}
      />

      <ConfirmDialog
        open={deletePostOpen}
        title={UI_STRINGS.post.deleteTitle}
        description={UI_STRINGS.post.deleteDesc}
        onNo={() => setDeletePostOpen(false)}
        onYes={async () => {
          setDeletePostOpen(false);
          await deletePost(post._id);
          showToast(UI_STRINGS.post.deletedToast);
          navigate('/', { replace: true });
        }}
      />

      <ConfirmDialog
        open={pinPostOpen}
        title={UI_STRINGS.post.pinReplaceTitle}
        description={UI_STRINGS.post.pinReplaceDesc}
        onNo={() => setPinPostOpen(false)}
        onYes={async () => {
          setPinPostOpen(false);
          await pinPost(post._id);
          showToast(UI_STRINGS.post.pinnedToast);
        }}
      />

      <ReportDialog
        postId={post._id}
        open={reportOpen}
        onClose={() => setReportOpen(false)}
      />
    </>
  );

  if (isDesktopModal) {
    const safeIdx = Math.min(mediaIdx, Math.max(0, images.length - 1));
    const currentImage = images[safeIdx];

    return (
      <>
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-6"
          role="dialog"
          aria-modal="true"
          aria-label={post.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) navigate(-1);
          }}
        >
          <div className="flex h-full max-h-[780px] w-full max-w-[1100px] overflow-hidden rounded-[16px] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow)]">
            {/* Left media pane */}
            <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[var(--bg)]">
              {currentImage ? (
                <>
                  <img
                    src={currentImage.url}
                    alt={post.title}
                    className="max-h-full max-w-full object-contain"
                  />
                  {images.length > 1 && (
                    <>
                      {safeIdx > 0 && (
                        <button
                          type="button"
                          aria-label={UI_STRINGS.common.back}
                          onClick={() => setMediaIdx((i) => Math.max(0, i - 1))}
                          className="absolute left-3 top-1/2 -translate-y-1/2 grid h-11 w-11 place-items-center rounded-full bg-[var(--surface)]/90 text-[var(--text)] shadow-[var(--shadow)] hover:bg-[var(--surface)] cursor-pointer"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                      )}
                      {safeIdx < images.length - 1 && (
                        <button
                          type="button"
                          aria-label={UI_STRINGS.postDetail.loadMoreComments}
                          onClick={() => setMediaIdx((i) => Math.min(images.length - 1, i + 1))}
                          className="absolute right-3 top-1/2 -translate-y-1/2 grid h-11 w-11 place-items-center rounded-full bg-[var(--surface)]/90 text-[var(--text)] shadow-[var(--shadow)] hover:bg-[var(--surface)] cursor-pointer"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      )}
                    </>
                  )}
                </>
              ) : video ? (
                <video src={video.url} controls preload="metadata" className="max-h-full w-full" />
              ) : paper ? (
                <div className="w-full max-w-[380px] p-6">
                  <LinkCard
                    kind="paper"
                    url={paper.url}
                    title={`${post.title}.pdf`}
                    subtitle={UI_STRINGS.post.pdfBadge}
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 text-[var(--muted)]">
                  <PostTypeIcon type={post.type} className="h-14 w-14" />
                  <span className="text-[15px] font-semibold">{POST_TYPE_LABELS[post.type]}</span>
                </div>
              )}
            </div>

            {/* Right panel */}
            <section className="flex w-[480px] shrink-0 flex-col border-l border-[var(--line)] bg-[var(--surface)]">
              <header className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3">
                <Link
                  to={`/profile/${post.authorId}`}
                  className="flex min-w-0 items-center gap-3 hover:underline"
                >
                  <UserAvatar name={authorName} avatarUrl={author?.avatarUrl} size="md" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[var(--text)]">{authorName}</p>
                    {author?.prodi && (
                      <p className="text-[13px] text-[var(--muted)]">{formatTag(author.prodi)}</p>
                    )}
                  </div>
                </Link>

                {renderPostMenu()}

                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  aria-label={UI_STRINGS.postDetail.closeModalAria}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--text)] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </header>

              <div className="flex-1 overflow-y-auto">
                <div className="border-b border-[var(--line)] px-4 py-3">
                  {renderPostMetaAndLinks(true)}
                </div>

                <div className="py-2">
                  <CommentList
                    comments={shownComments}
                    onReply={handleReplyClick}
                    onDelete={(cid) => setDeleteCommentId(cid)}
                    expandedParentIds={expandedParents}
                    inlineDesktop
                    hasMore={visibleComments < postComments.length}
                    onLoadMore={() => setVisibleComments((prev) => prev + LIMITS.pageSize)}
                  />
                </div>
              </div>

              <div className="border-t border-[var(--line)] px-4 py-2.5">
                {renderActionRow()}
                <p className="mt-1 text-[13px] text-[var(--muted)]">
                  {formatFullDate(post.createdAt)}
                </p>
              </div>

              <footer className="border-t border-[var(--line)] px-4 py-3">
                {viewRole === 'guest' ? (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => setLoginPrompt({ action: 'comment', authorName })}
                  >
                    {UI_STRINGS.postDetail.loginToComment}
                  </Button>
                ) : (
                  <>
                    {replyTarget && (
                      <div className="mb-1.5 flex items-center justify-between text-[13px] text-[var(--muted)]">
                        <span className="truncate">
                          {UI_STRINGS.postDetail.replyingTo(replyTargetName)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setReplyTarget(null)}
                          aria-label={UI_STRINGS.postDetail.cancelReplyAria}
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--text)] cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                    <form onSubmit={handleCommentSubmit} className="flex items-center gap-2.5">
                      <UserAvatar
                        name={user?.name ?? UI_STRINGS.common.guestName}
                        avatarUrl={user?.avatarUrl}
                        size="sm"
                        className="h-9 w-9 shrink-0 text-[13px]"
                      />
                      <div className="flex min-w-0 flex-1 items-center rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 focus-within:border-[var(--hi)]">
                        <input
                          ref={desktopInputRef}
                          type="text"
                          maxLength={1000}
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder={UI_STRINGS.postDetail.commentPlaceholder}
                          aria-label={UI_STRINGS.postDetail.commentPlaceholder}
                          className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!commentText.trim() || submittingComment}
                          className="ml-2 shrink-0 text-[14px] font-bold text-[var(--hi)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
                        >
                          {UI_STRINGS.postDetail.sendComment}
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </footer>
            </section>
          </div>
        </div>
        {renderDialogs()}
      </>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px]">
      <div className="shell-cols shell-cols--with-right">
        <section className="min-h-[calc(100dvh-56px)] min-[720px]:min-h-dvh min-[720px]:border-x min-[720px]:border-[var(--line)] -mx-5 min-[720px]:mx-0">
          <PageHeader
            title={UI_STRINGS.postDetail.headerTitle}
            onBack={() => navigate(-1)}
          />

          <article className="border-b border-[var(--line)] px-5 py-4">
            <div className="flex items-center gap-3">
              <Link
                to={`/profile/${post.authorId}`}
                className="flex min-w-0 items-center gap-3 hover:underline"
              >
                <UserAvatar name={authorName} avatarUrl={author?.avatarUrl} size="md" />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[var(--text)]">{authorName}</p>
                  {author?.prodi && (
                    <p className="text-[14px] text-[var(--muted)]">{formatTag(author.prodi)}</p>
                  )}
                </div>
              </Link>

              <div className="-mr-2 ml-auto">{renderPostMenu()}</div>
            </div>

            {renderPostMetaAndLinks(false)}

            {images.length > 0 && (
              <div className="mt-3 flex flex-col gap-2">
                {images.map((img, idx) => (
                  <img
                    key={img.publicId || idx}
                    src={img.url}
                    alt={post.title}
                    className="w-full rounded-[16px] border border-[var(--line)] object-cover"
                  />
                ))}
              </div>
            )}

            {video && (
              <div className="mt-3 overflow-hidden rounded-[16px] border border-[var(--line)] bg-[var(--hi)]">
                <video src={video.url} controls preload="metadata" className="w-full" />
              </div>
            )}

            {paper && (
              <div className="mt-3">
                <LinkCard
                  kind="paper"
                  url={paper.url}
                  title={`${post.title}.pdf`}
                  subtitle={UI_STRINGS.post.pdfBadge}
                />
              </div>
            )}

            <p className="mt-4 text-[14px] text-[var(--muted)]">
              {formatFullDate(post.createdAt)}
            </p>

            <div className="mt-3 border-t border-[var(--line)] pt-3">
              {renderActionRow()}
            </div>
          </article>

          {viewRole === 'guest' ? (
            <div className="border-b border-[var(--line)] px-5 py-4">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setLoginPrompt({ action: 'comment', authorName })}
              >
                {UI_STRINGS.postDetail.loginToComment}
              </Button>
            </div>
          ) : (
            <div className="border-b border-[var(--line)] px-5 py-4">
              {replyTarget && (
                <div className="mb-2 flex items-center justify-between text-[13px] text-[var(--muted)]">
                  <span className="truncate">
                    {UI_STRINGS.postDetail.replyingTo(replyTargetName)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setReplyTarget(null)}
                    aria-label={UI_STRINGS.postDetail.cancelReplyAria}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              <form onSubmit={handleCommentSubmit} className="flex gap-3">
                <UserAvatar
                  name={user?.name ?? UI_STRINGS.common.guestName}
                  avatarUrl={user?.avatarUrl}
                  size="md"
                />
                <div className="flex-1 space-y-2">
                  <Textarea
                    id="detail-comment-input"
                    maxLength={1000}
                    placeholder={UI_STRINGS.postDetail.commentPlaceholder}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    className="min-h-[80px]"
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={!commentText.trim() || submittingComment}
                    >
                      {UI_STRINGS.postDetail.sendComment}
                    </Button>
                  </div>
                </div>
              </form>
            </div>
          )}

          <div className="py-2">
            <CommentList
              comments={shownComments}
              onReply={handleReplyClick}
              onDelete={(cid) => setDeleteCommentId(cid)}
              expandedParentIds={expandedParents}
              hasMore={visibleComments < postComments.length}
              onLoadMore={() => setVisibleComments((prev) => prev + LIMITS.pageSize)}
            />
          </div>
        </section>

        <div className="shell-right-rail">
          <RightRail />
        </div>
      </div>

      {renderDialogs()}
    </div>
  );
}
