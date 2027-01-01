import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UI_STRINGS } from '../lib/constants';
import { formatFullDate, formatRelativeTime } from '../lib/time';
import { cn } from '../lib/utils';
import type { Comment } from '../types/comment';
import { UserAvatar } from './UserAvatar';
import { Button } from './ui/button';
import { Skeleton } from './ui/skeleton';

interface CommentListProps {
  comments: Comment[];
  onReply: (comment: Comment) => void;
  onDelete: (commentId: string) => void;
  expandedParentIds?: ReadonlySet<string>;
  inlineDesktop?: boolean;
  loading?: boolean;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  emptyText?: string;
}

const REPLY_PAGE_SIZE = 3;

export function CommentList({
  comments,
  onReply,
  onDelete,
  expandedParentIds,
  inlineDesktop = false,
  loading = false,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  emptyText = UI_STRINGS.postDetail.emptyComments,
}: CommentListProps) {
  const { user, getUserById } = useAuth();
  const [shownReplies, setShownReplies] = useState<Record<string, number>>({});

  if (loading) {
    return (
      <div className="space-y-4 px-4 py-4" aria-busy="true">
        {[1, 2, 3].map((idx) => (
          <div key={idx} className="flex gap-3">
            <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (comments.length === 0) {
    return (
      <p className="px-4 py-8 text-center text-[15px] text-[var(--muted)]">
        {emptyText}
      </p>
    );
  }

  const renderCommentRow = (comment: Comment, isReply: boolean) => {
    const author = getUserById(comment.authorId);
    const authorName = author?.name ?? UI_STRINGS.common.guestName;
    const replyToAuthor = comment.replyToId ? getUserById(comment.replyToId) : undefined;
    const replyToName = replyToAuthor?.name ?? UI_STRINGS.common.guestName;
    const isOwner = Boolean(user && user._id === comment.authorId);

    return (
      <div
        key={comment._id}
        className={cn('flex gap-3 py-2.5', isReply && 'ml-11 min-[720px]:ml-12')}
      >
        <Link
          to={`/profile/${comment.authorId}`}
          className="shrink-0 self-start rounded-full"
          aria-label={authorName}
        >
          {isReply ? (
            <UserAvatar
              name={authorName}
              avatarUrl={author?.avatarUrl}
              size="sm"
              className="h-7 w-7 text-[11px]"
            />
          ) : (
            <UserAvatar
              name={authorName}
              avatarUrl={author?.avatarUrl}
              size="sm"
              className="h-9 w-9 text-[13px]"
            />
          )}
        </Link>

        <div className="min-w-0 flex-1 overflow-x-hidden [overflow-wrap:anywhere]">
          <div className={cn(inlineDesktop && 'min-[940px]:inline')}>
            <Link
              to={`/profile/${comment.authorId}`}
              className="font-semibold text-[14px] text-[var(--text)] hover:underline"
            >
              {authorName}
            </Link>{' '}
            <time
              dateTime={comment.createdAt}
              title={formatFullDate(comment.createdAt)}
              className={cn(
                'text-[13px] text-[var(--muted)]',
                inlineDesktop && 'min-[940px]:hidden'
              )}
            >
              {formatRelativeTime(comment.createdAt)}
            </time>
          </div>

          <p
            className={cn(
              'mt-0.5 whitespace-pre-wrap text-[15px] leading-[1.45] text-[var(--text)]',
              inlineDesktop && 'min-[940px]:mt-0 min-[940px]:ml-1.5 min-[940px]:inline'
            )}
          >
            {comment.replyToId && (
              <span className="font-medium text-[var(--hi)]">@{replyToName} </span>
            )}
            {comment.text}
          </p>

          <div className="mt-0.5 flex flex-wrap items-center gap-4">
            {inlineDesktop && (
              <time
                dateTime={comment.createdAt}
                title={formatFullDate(comment.createdAt)}
                className="hidden text-[13px] text-[var(--muted)] min-[940px]:inline"
              >
                {formatRelativeTime(comment.createdAt)}
              </time>
            )}
            <button
              type="button"
              onClick={() => onReply(comment)}
              className="min-h-[32px] text-[13px] font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              {UI_STRINGS.postDetail.reply}
            </button>
            {isOwner && (
              <button
                type="button"
                onClick={() => onDelete(comment._id)}
                className="min-h-[32px] text-[13px] font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                {UI_STRINGS.post.delete}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="px-4">
      {comments.map((comment) => {
        const replies = comment.replies ?? [];
        const baseShown = shownReplies[comment._id] ?? 0;
        const shownCount = expandedParentIds?.has(comment._id)
          ? Math.max(baseShown, replies.length)
          : baseShown;
        const visibleReplies = replies.slice(0, shownCount);
        const remaining = replies.length - visibleReplies.length;

        return (
          <div key={comment._id}>
            {renderCommentRow(comment, false)}

            {visibleReplies.map((reply) => renderCommentRow(reply, true))}

            {replies.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setShownReplies((prev) => {
                    const current = prev[comment._id] ?? 0;
                    const effective = expandedParentIds?.has(comment._id)
                      ? Math.max(current, replies.length)
                      : current;
                    return {
                      ...prev,
                      [comment._id]:
                        effective >= replies.length ? 0 : effective + REPLY_PAGE_SIZE,
                    };
                  });
                }}
                className="ml-11 flex min-h-[32px] items-center gap-3 text-[13px] font-semibold text-[var(--muted)] hover:text-[var(--text)] min-[720px]:ml-12 cursor-pointer"
              >
                <span aria-hidden="true" className="h-px w-8 bg-[var(--muted)]" />
                {remaining > 0
                  ? UI_STRINGS.postDetail.viewReplies(remaining, visibleReplies.length > 0)
                  : UI_STRINGS.postDetail.hideReplies}
              </button>
            )}
          </div>
        );
      })}

      {hasMore && onLoadMore && (
        <div className="py-3 text-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loadingMore}
            onClick={onLoadMore}
          >
            {loadingMore ? UI_STRINGS.common.loading : UI_STRINGS.postDetail.loadMoreComments}
          </Button>
        </div>
      )}
    </div>
  );
}

