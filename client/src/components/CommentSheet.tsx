import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { mapApiComment } from '../api/mappers';
import { createCommentApi, deleteCommentApi, listCommentsApi } from '../api/posts';
import { useAuth } from '../context/AuthContext';
import { UI_STRINGS } from '../lib/constants';
import type { Comment } from '../types/comment';
import { CommentList } from './CommentList';
import { ConfirmDialog } from './ConfirmDialog';
import { UserAvatar } from './UserAvatar';
import { Button } from './ui/button';
import { useToast } from './ui/toast';

interface CommentSheetProps {
  open: boolean;
  postId: string | null;
  onClose: () => void;
  onCommentCountChange?: (postId: string, delta: number) => void;
  onRequireLogin?: () => void;
}

const COMMENTS_LIMIT = 20;

export function CommentSheet({
  open,
  postId,
  onClose,
  onCommentCountChange,
  onRequireLogin,
}: CommentSheetProps) {
  const { user, viewRole, getUserById, upsertPeople } = useAuth();
  const { showToast } = useToast();

  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [replyTarget, setReplyTarget] = useState<Comment | null>(null);
  const [expandedParents, setExpandedParents] = useState<Set<string>>(() => new Set());
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  const fetchComments = useCallback(
    async (targetPostId: string, pageNum: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      try {
        const res = await listCommentsApi(targetPostId, {
          page: pageNum,
          limit: COMMENTS_LIMIT,
        });
        const mapped: Comment[] = [];
        const people = [];
        for (const raw of res.items) {
          const { comment, people: p } = mapApiComment(raw);
          mapped.push(comment);
          people.push(...p);
        }
        upsertPeople(people);
        setComments((prev) => (append ? [...prev, ...mapped] : mapped));
        setPage(pageNum);
        setHasMore(pageNum * COMMENTS_LIMIT < res.total);
      } catch {
        showToast(UI_STRINGS.common.errorGeneric);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [showToast, upsertPeople]
  );

  useEffect(() => {
    if (!open || !postId) return;
    setReplyTarget(null);
    setText('');
    setExpandedParents(new Set());
    void fetchComments(postId, 1, false);
  }, [open, postId, fetchComments]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleteTargetId) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open, deleteTargetId, onClose]);

  if (!open || !postId) return null;

  const handleReplyClick = (comment: Comment) => {
    if (viewRole === 'guest') {
      onRequireLogin?.();
      return;
    }
    setReplyTarget(comment);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || submitting) return;
    if (viewRole === 'guest') {
      onRequireLogin?.();
      return;
    }
    setSubmitting(true);
    try {
      const raw = await createCommentApi(postId, trimmed, replyTarget?._id);
      const { comment: created, people } = mapApiComment(raw);
      upsertPeople(people);

      if (created.parentId) {
        const parentId = created.parentId;
        setComments((prev) =>
          prev.map((c) =>
            c._id === parentId ? { ...c, replies: [...c.replies, created] } : c
          )
        );
        setExpandedParents((prev) => new Set(prev).add(parentId));
      } else {
        setComments((prev) => [created, ...prev]);
      }

      onCommentCountChange?.(postId, 1);
      setText('');
      setReplyTarget(null);
    } catch {
      showToast(UI_STRINGS.common.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    const targetId = deleteTargetId;
    setDeleteTargetId(null);

    try {
      await deleteCommentApi(targetId);
      let removedCount = 1;
      setComments((prev) => {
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
      onCommentCountChange?.(postId, -removedCount);
    } catch {
      showToast(UI_STRINGS.common.errorGeneric);
    }
  };

  const replyTargetName = replyTarget
    ? (getUserById(replyTarget.authorId)?.name ?? UI_STRINGS.common.guestName)
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label={UI_STRINGS.postDetail.commentsTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="mx-auto flex h-[88dvh] max-h-[88dvh] w-full max-w-[600px] flex-col rounded-t-[24px] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow)]">
        <div aria-hidden="true" className="mx-auto my-2.5 h-1 w-10 rounded-full bg-[var(--muted)]" />
        <header className="relative flex items-center justify-center border-b border-[var(--line)] px-4 pb-2.5">
          <h2 className="text-[16px] font-bold text-[var(--text)]">
            {UI_STRINGS.postDetail.commentsTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={UI_STRINGS.postDetail.closeModalAria}
            className="absolute right-2 top-1/2 -translate-y-1/2 grid h-11 w-11 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto py-1">
          <CommentList
            comments={comments}
            onReply={handleReplyClick}
            onDelete={(id) => setDeleteTargetId(id)}
            expandedParentIds={expandedParents}
            loading={loading}
            hasMore={hasMore}
            loadingMore={loadingMore}
            onLoadMore={() => {
              if (!loadingMore && hasMore) {
                void fetchComments(postId, page + 1, true);
              }
            }}
          />
        </div>

        <footer className="border-t border-[var(--line)] bg-[var(--surface)] px-4 pt-2 pb-[calc(12px+env(safe-area-inset-bottom))]">
          {viewRole === 'guest' ? (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => onRequireLogin?.()}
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
              <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
                <UserAvatar
                  name={user?.name ?? UI_STRINGS.common.guestName}
                  avatarUrl={user?.avatarUrl}
                  size="sm"
                  className="h-9 w-9 shrink-0 text-[13px]"
                />
                <div className="flex min-w-0 flex-1 items-center rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 focus-within:border-[var(--hi)]">
                  <input
                    ref={inputRef}
                    type="text"
                    maxLength={1000}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={UI_STRINGS.postDetail.commentPlaceholder}
                    aria-label={UI_STRINGS.postDetail.commentPlaceholder}
                    className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!text.trim() || submitting}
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

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title={UI_STRINGS.postDetail.deleteCommentTitle}
        description={UI_STRINGS.postDetail.deleteCommentDesc}
        onNo={() => setDeleteTargetId(null)}
        onYes={handleConfirmDelete}
      />
    </div>
  );
}
