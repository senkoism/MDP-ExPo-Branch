import {
  ArrowLeft,
  Bookmark,
  Download,
  ExternalLink,
  Heart,
  MessageCircle,
  Share2,
  Star,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ActionButton } from '../components/ActionButton';
import { EmptyState } from '../components/EmptyState';
import { GuestPromptDialog } from '../components/GuestPromptDialog';
import { PostTypeIcon } from '../components/PostCard';
import { TagChip } from '../components/TagChip';
import { UserAvatar } from '../components/UserAvatar';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Dialog } from '../components/ui/dialog';
import { Textarea } from '../components/ui/input';
import { useToast } from '../components/ui/toast';
import { useAuth } from '../context/AuthContext';
import { POST_TYPE_LABELS, UI_STRINGS } from '../lib/constants';
import { MOCK_GITHUB_REPOS } from '../lib/mockData';
import { formatRelativeDate } from '../lib/utils';

export function PostDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    user,
    posts,
    comments,
    toggleLike,
    toggleSave,
    incrementShare,
    addComment,
    deleteComment,
    deletePost,
  } = useAuth();

  const [commentText, setCommentText] = useState('');
  const [guestPromptOpen, setGuestPromptOpen] = useState(false);
  const [deletePostOpen, setDeletePostOpen] = useState(false);
  const [deleteCommentId, setDeleteCommentId] = useState<string | null>(null);

  const post = posts.find((p) => p._id === id);

  if (!post) {
    return (
      <EmptyState
        icon={<MessageCircle />}
        title="Karya tidak ditemukan"
        description="Karya yang Anda cari mungkin telah dihapus atau tidak tersedia."
        actionLabel={UI_STRINGS.postDetail.back}
        onAction={() => navigate('/')}
      />
    );
  }

  const isOwner = user?._id === post.author._id;
  const isLiked = user ? post.likes.includes(user._id) : false;
  const isSaved = user ? user.savedPosts.includes(post._id) : false;
  const postComments = comments.filter((c) => c.post === post._id);
  const coverImage = post.media.find((m) => m.resourceType === 'image');
  const paperFile = post.media.find((m) => m.resourceType === 'raw');
  const repoInfo = post.repoUrl ? MOCK_GITHUB_REPOS[post.repoUrl] : undefined;

  const requireLoginOr = (fn: () => void) => {
    if (!user) {
      setGuestPromptOpen(true);
      return;
    }
    fn();
  };

  const handleShare = async () => {
    requireLoginOr(async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
      } catch {
        // Ignore clipboard errors in non-HTTPS contexts
      }
      incrementShare(post._id);
      showToast(UI_STRINGS.postDetail.linkCopied);
    });
  };

  const handleSave = () => {
    requireLoginOr(() => {
      toggleSave(post._id);
      showToast(isSaved ? UI_STRINGS.postDetail.unsavedToast : UI_STRINGS.postDetail.savedToast);
    });
  };

  const handleCommentSubmit = (e: FormEvent) => {
    e.preventDefault();
    requireLoginOr(() => {
      if (!commentText.trim()) return;
      addComment(post._id, commentText.trim());
      setCommentText('');
    });
  };

  return (
    <div className="mx-auto flex max-w-[780px] flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
          <span>{UI_STRINGS.postDetail.back}</span>
        </Button>

        {isOwner && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/post/${post._id}/edit`)}
            >
              {UI_STRINGS.postDetail.editPost}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeletePostOpen(true)}
            >
              <Trash2 className="h-4 w-4" />
              <span>{UI_STRINGS.postDetail.deletePost}</span>
            </Button>
          </div>
        )}
      </div>

      <article className="overflow-hidden rounded-[16px] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow)]">
        <div className="relative h-[240px] w-full bg-[var(--hi)] sm:h-[320px]">
          {coverImage ? (
            <img
              src={coverImage.url}
              alt={post.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[var(--on-hi)]">
              <PostTypeIcon type={post.type} className="h-16 w-16" />
            </div>
          )}
          <div className="absolute left-4 top-4">
            <Badge variant="alt" icon={<PostTypeIcon type={post.type} />}>
              {POST_TYPE_LABELS[post.type]}
            </Badge>
          </div>
        </div>

        <div className="flex flex-col gap-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to={`/profile/${post.author._id}`}
              className="flex items-center gap-3 hover:underline"
            >
              <UserAvatar name={post.author.name} avatarUrl={post.author.avatarUrl} />
              <div>
                <p className="font-semibold text-[var(--text)]">{post.author.name}</p>
                <p className="text-[13px] text-[var(--muted)]">
                  {post.author.prodi ? `#${post.author.prodi} · ` : ''}
                  {formatRelativeDate(post.createdAt)}
                </p>
              </div>
            </Link>

            {paperFile && (
              <a
                href={paperFile.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-[36px] items-center gap-2 rounded-[12px] border-2 border-[var(--text)] px-3.5 text-[14px] font-semibold text-[var(--text)] hover:bg-[var(--soft)]"
              >
                <Download className="h-4 w-4" />
                <span>{UI_STRINGS.postDetail.downloadPaper}</span>
              </a>
            )}
          </div>

          <div>
            <h1 className="font-heading text-[26px] font-bold text-[var(--text)] sm:text-[32px]">
              {post.title}
            </h1>
            <p className="mt-3 whitespace-pre-line text-[16px] text-[var(--text)]">
              {post.description}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <TagChip key={tag} tag={tag} />
            ))}
          </div>

          {post.collaborators.length > 0 && (
            <div className="rounded-[12px] border border-[var(--line)] bg-[var(--soft)] p-4">
              <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                {UI_STRINGS.postDetail.collaborators}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-3">
                {post.collaborators.map((collab) => (
                  <Link
                    key={collab._id}
                    to={`/profile/${collab._id}`}
                    className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] py-1 pl-1 pr-3 text-[14px] font-semibold text-[var(--text)] hover:bg-[var(--soft)]"
                  >
                    <UserAvatar name={collab.name} avatarUrl={collab.avatarUrl} size="sm" />
                    <span>{collab.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {post.repoUrl && (
            <div className="card-zzz p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[14px] font-semibold text-[var(--text)]">
                  {UI_STRINGS.postDetail.githubRepo}
                </p>
                <a
                  href={post.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--hi)] hover:underline"
                >
                  <span>{UI_STRINGS.postDetail.viewOnGithub}</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
              {repoInfo ? (
                <div className="mt-2 flex flex-col gap-2">
                  <p className="text-[14px] font-semibold text-[var(--text)]">
                    {repoInfo.fullName}
                  </p>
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
                <p className="mt-1 text-[14px] text-[var(--muted)]">{post.repoUrl}</p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 border-t border-[var(--line)] pt-4">
            <ActionButton
              icon={<Heart />}
              label="Suka"
              count={post.likes.length}
              pressed={isLiked}
              variant="solid"
              onClick={() => requireLoginOr(() => toggleLike(post._id))}
            />
            <ActionButton
              icon={<MessageCircle />}
              label="Komentar"
              count={postComments.length}
              onClick={() => document.getElementById('comment-input')?.focus()}
            />
            <ActionButton
              icon={<Share2 />}
              label="Bagikan"
              count={post.shareCount}
              onClick={handleShare}
            />
            <div className="flex-1" />
            <ActionButton
              icon={<Bookmark />}
              label="Simpan"
              pressed={isSaved}
              onClick={handleSave}
            />
          </div>
        </div>
      </article>

      <section className="rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow)]">
        <h2 className="font-heading text-[20px] font-bold text-[var(--text)]">
          {UI_STRINGS.postDetail.commentsTitle} ({postComments.length})
        </h2>

        <form onSubmit={handleCommentSubmit} className="mt-4 flex flex-col gap-3">
          <Textarea
            id="comment-input"
            placeholder={UI_STRINGS.postDetail.commentPlaceholder}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
          />
          <div className="flex justify-end">
            <Button type="submit">{UI_STRINGS.postDetail.sendComment}</Button>
          </div>
        </form>

        <div className="mt-6 flex flex-col gap-4">
          {postComments.length === 0 ? (
            <p className="text-[14px] text-[var(--muted)]">
              {UI_STRINGS.postDetail.emptyComments}
            </p>
          ) : (
            postComments.map((comment) => {
              const canDelete = user?._id === comment.author._id;
              return (
                <div
                  key={comment._id}
                  className="card-zzz flex items-start justify-between gap-3 p-4"
                >
                  <div className="flex items-start gap-3">
                    <UserAvatar
                      name={comment.author.name}
                      avatarUrl={comment.author.avatarUrl}
                      size="sm"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/profile/${comment.author._id}`}
                          className="text-[14px] font-semibold text-[var(--text)] hover:underline"
                        >
                          {comment.author.name}
                        </Link>
                        <span className="text-[12px] text-[var(--muted)]">
                          {formatRelativeDate(comment.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-[15px] text-[var(--text)]">{comment.text}</p>
                    </div>
                  </div>

                  {canDelete && (
                    <Button
                      variant="ghost"
                      size="iconSm"
                      aria-label={UI_STRINGS.postDetail.deleteCommentTitle}
                      onClick={() => setDeleteCommentId(comment._id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      <GuestPromptDialog
        open={guestPromptOpen}
        onClose={() => setGuestPromptOpen(false)}
      />

      <Dialog
        open={deletePostOpen}
        onClose={() => setDeletePostOpen(false)}
        title={UI_STRINGS.postDetail.deleteConfirmTitle}
        description={UI_STRINGS.postDetail.deleteConfirmDesc}
      >
        <Button variant="outline" onClick={() => setDeletePostOpen(false)}>
          {UI_STRINGS.postDetail.cancel}
        </Button>
        <Button
          onClick={() => {
            deletePost(post._id);
            setDeletePostOpen(false);
            navigate('/');
          }}
        >
          {UI_STRINGS.postDetail.confirmDelete}
        </Button>
      </Dialog>

      <Dialog
        open={deleteCommentId !== null}
        onClose={() => setDeleteCommentId(null)}
        title={UI_STRINGS.postDetail.deleteCommentTitle}
        description={UI_STRINGS.postDetail.deleteCommentDesc}
      >
        <Button variant="outline" onClick={() => setDeleteCommentId(null)}>
          {UI_STRINGS.postDetail.cancel}
        </Button>
        <Button
          onClick={() => {
            if (deleteCommentId) deleteComment(deleteCommentId);
            setDeleteCommentId(null);
          }}
        >
          {UI_STRINGS.postDetail.confirmDelete}
        </Button>
      </Dialog>
    </div>
  );
}

