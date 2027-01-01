import {
  Bookmark,
  Ellipsis,
  Heart,
  MessageCircle,
  Share2,
  Star,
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
import { formatFullDate, formatRelativeTime } from '../lib/time';
import { formatTag } from '../lib/utils';
import { isGitHubRepoUrl } from '../lib/validators';
import type { Comment } from '../types/comment';
import type { GitHubRepoInfo, Post } from '../types/post';
import type { User } from '../types/user';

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

  const [fetchedPost, setFetchedPost] = useState<Post | null>(null);
  const [postLoading, setPostLoading] = useState(true);
  const [postComments, setPostComments] = useState<Comment[]>([]);
  const [repoInfo, setRepoInfo] = useState<GitHubRepoInfo | undefined>(undefined);
  const [commentText, setCommentText] = useState('');
  const [visibleComments, setVisibleComments] = useState<number>(LIMITS.pageSize);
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
        const { comment, person } = mapApiComment(rawComment);
        mappedComments.push(comment);
        if (person) people.push(person);
      }
      upsertPeople(people);
      setFetchedPost(mappedPost);
      setPostComments(mappedComments);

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

  const handleCommentSubmit = (e: FormEvent) => {
    e.preventDefault();
    requireAuthOr('comment', async () => {
      const text = commentText.trim();
      if (!text) return;
      const rawComment = await createCommentApi(post._id, text);
      const { comment, person } = mapApiComment(rawComment);
      if (person) upsertPeople([person]);
      setPostComments((prev) => [comment, ...prev]);
      setCommentText('');
    });
  };

  return (
    <div className="mx-auto max-w-[1200px]">
      <div className="shell-cols shell-cols--with-right">
        <section className="min-h-[calc(100dvh-56px)] min-[720px]:min-h-dvh min-[720px]:border-x min-[720px]:border-[var(--line)] -mx-5 min-[720px]:mx-0">
          <PageHeader
            title={UI_STRINGS.postDetail.headerTitle}
            onBack={() => navigate(-1)}
          />

          {/* Expanded post */}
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

                  <div ref={postMenuRef} className="relative ml-auto">
                    <button
                      type="button"
                      aria-label={UI_STRINGS.post.menuLabel}
                      aria-expanded={postMenuOpen}
                      onClick={() => setPostMenuOpen((prev) => !prev)}
                      className="grid h-8 w-8 place-items-center rounded-[12px] text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--text)] cursor-pointer"
                    >
                      <Ellipsis className="h-4 w-4" />
                    </button>

                    {postMenuOpen && (
                      <div
                        role="menu"
                        className="absolute right-0 top-9 z-20 min-w-[168px] rounded-[12px] border border-[var(--line)] bg-[var(--surface)] p-1 shadow-[var(--shadow)]"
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
                                {user?.pinnedPost === post._id
                                  ? UI_STRINGS.post.unpin
                                  : UI_STRINGS.post.pin}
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
                </div>

              <h2 className="mt-3 font-heading text-[24px] font-bold leading-tight text-[var(--text)]">
                {post.title}
              </h2>

              <p className="mt-2 whitespace-pre-wrap text-[16px] leading-[1.55] text-[var(--text)]">
                {post.description}
              </p>

              {/* Tags */}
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

              {/* Full-width media */}
              {
                images.length > 0 && (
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
                )
              }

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

              {/* Links */}
              {post.links.length > 0 && (
                <div className="mt-3 space-y-2">
                  {post.links.map((url) => (
                    <LinkCard key={url} url={url} />
                  ))}
                </div>
              )}

              {/* Collaborators */}
              {
                collaborators.length > 0 && (
                  <div className="mt-4">
                    <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                      {UI_STRINGS.postDetail.collaborators}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {
                        collaborators.map((collab) => (
                          <Link
                            key={collab._id}
                            to={`/profile/${collab._id}`}
                            className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] py-1 pl-1 pr-3 text-[14px] font-semibold text-[var(--text)] hover:bg-[var(--soft)]"
                          >
                            <UserAvatar name={collab.name} avatarUrl={collab.avatarUrl} size="sm" />
                            <span>{collab.name}</span>
                          </Link>
                        ))
                      }
                    </div>
                  </div>
                )
              }

              {/* GitHub repo info card */}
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

              {/* Full timestamp */}
              <p className="mt-4 text-[14px] text-[var(--muted)]">
                {formatFullDate(post.createdAt)}
              </p>

              {/* Action row */}
              <div className="mt-3 flex items-center gap-1 border-t border-[var(--line)] pt-3">
                <ActionButton
                  variant="bare"
                  icon={<MessageCircle />}
                  label={UI_STRINGS.postDetail.commentActionAria}
                  count={postComments.length}
                  onClick={() =>
                    requireAuthOr('comment', () => {
                      document.getElementById('detail-comment-input')?.focus();
                    })
                  }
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
          </article>

          {/* Comment box */}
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
            <form onSubmit={handleCommentSubmit} className="flex gap-3 border-b border-[var(--line)] px-5 py-4">
              <UserAvatar
                name={user?.name ?? UI_STRINGS.common.guestName}
                avatarUrl={user?.avatarUrl}
                size="md"
              />
              <div className="flex-1 space-y-2">
                <Textarea
                  id="detail-comment-input"
                  placeholder={UI_STRINGS.postDetail.commentPlaceholder}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  className="min-h-[80px]"
                />
                <div className="flex justify-end">
                  <Button type="submit" variant="primary" size="sm">
                    {UI_STRINGS.postDetail.sendComment}
                  </Button>
                </div>
              </div>
            </form>
          )}

          {/* Comments list */}
          {shownComments.length === 0 ? (
            <p className="px-5 py-8 text-center text-[15px] text-[var(--muted)]">
              {UI_STRINGS.postDetail.emptyComments}
            </p>
          ) : (
            <div>
              {shownComments.map((comment) => {
                const commentAuthor = getUserById(comment.authorId);
                const commentAuthorName = commentAuthor?.name ?? UI_STRINGS.common.guestName;
                const isCommentOwner = user?._id === comment.authorId;
                return (
                  <div
                    key={comment._id}
                    className="flex gap-3 border-b border-[var(--line)] px-5 py-4"
                  >
                    <UserAvatar
                      name={commentAuthorName}
                      avatarUrl={commentAuthor?.avatarUrl}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[14px]">
                        <Link
                          to={`/profile/${comment.authorId}`}
                          className="font-semibold text-[var(--text)] hover:underline"
                        >
                          {commentAuthorName}
                        </Link>
                        <span aria-hidden="true" className="text-[var(--muted)]">·</span>
                        <span className="text-[var(--muted)]">{formatRelativeTime(comment.createdAt)}</span>
                        {isCommentOwner && (
                          <button
                            type="button"
                            aria-label={UI_STRINGS.postDetail.deleteCommentTitle}
                            onClick={() => setDeleteCommentId(comment._id)}
                            className="ml-auto grid h-8 w-8 place-items-center rounded-[12px] text-[var(--muted)] hover:bg-[var(--soft)] cursor-pointer"
                          >
                            <Ellipsis className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-[15px] text-[var(--text)]">
                        {comment.text}
                      </p>
                    </div>
                  </div>
                );
              })}

              {visibleComments < postComments.length && (
                <div className="flex justify-center p-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setVisibleComments((prev) => prev + LIMITS.pageSize)}
                  >
                    {UI_STRINGS.postDetail.loadMoreComments}
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>

        <div className="shell-right-rail">
          <RightRail />
        </div>
      </div>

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
      onYes={async () => {
        if (deleteCommentId) {
          await deleteCommentApi(deleteCommentId);
          setPostComments((prev) => prev.filter((c) => c._id !== deleteCommentId));
        }
        setDeleteCommentId(null);
      }}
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
    </div>
  );
}
