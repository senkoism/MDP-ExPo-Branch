import {
  AppWindow,
  Bookmark,
  FileText,
  Heart,
  Image,
  MessageCircle,
  Share2,
  Video,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { POST_TYPE_LABELS } from '../lib/constants';
import { formatCompactCount, formatFullDate, formatRelativeTime } from '../lib/time';
import { formatTag } from '../lib/utils';
import type { Post, PostType } from '../types/post';
import { ActionButton } from './ActionButton';
import { UserAvatar } from './UserAvatar';
import { Badge } from './ui/badge';

function FeedTypeIcon({ type, className }: { type: PostType; className?: string }) {
  switch (type) {
    case 'app':
      return <AppWindow className={className} strokeWidth={2} />;
    case 'photo':
      return <Image className={className} strokeWidth={2} />;
    case 'video':
      return <Video className={className} strokeWidth={2} />;
    case 'paper':
      return <FileText className={className} strokeWidth={2} />;
  }
}

export interface FeedPostProps {
  post: Post;
  isLiked: boolean;
  isSaved: boolean;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onShare: (postId: string) => void;
  onComment: (postId: string) => void;
}

export function FeedPost({
  post,
  isLiked,
  isSaved,
  onToggleLike,
  onToggleSave,
  onShare,
  onComment,
}: FeedPostProps) {
  const [mediaError, setMediaError] = useState(false);

  const firstMedia = post.media[0];
  const hasVisualMedia =
    !mediaError &&
    firstMedia &&
    (firstMedia.resourceType === 'image' || firstMedia.resourceType === 'video');

  const likesCount = post.likes.length;
  const shareCount = post.shareCount;
  const fullDate = formatFullDate(post.createdAt);
  const relativeTime = formatRelativeTime(post.createdAt);

  return (
    <article className="relative flex gap-3 border-b border-line bg-transparent px-4 py-3 transition-colors duration-150 hover:bg-soft has-[a[data-row-link]:focus-visible]:outline-[3px] has-[a[data-row-link]:focus-visible]:outline-[var(--ring)] has-[a[data-row-link]:focus-visible]:outline-offset-2">
      <div className="shrink-0">
        <UserAvatar name={post.author.name} avatarUrl={post.author.avatarUrl} />
      </div>

      <div className="min-w-0 flex-1">
        {/* 1. Header line */}
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <Link
            to={`/profile/${post.author._id}`}
            className="relative z-10 truncate text-[16px] font-semibold text-text hover:underline"
          >
            {post.author.name}
          </Link>
          {post.author.prodi && (
            <span className="text-[14px] text-muted">
              {formatTag(post.author.prodi)}
            </span>
          )}
          <span aria-hidden="true" className="text-[14px] text-muted">
            ·
          </span>
          <time
            dateTime={post.createdAt}
            title={fullDate}
            className="text-[14px] text-muted"
          >
            {relativeTime}
          </time>
        </div>

        {/* 2. Title */}
        <h2 className="mt-1 font-heading text-[20px] font-semibold leading-[1.1] text-text">
          <Link
            data-row-link=""
            to={`/post/${post._id}`}
            className="after:absolute after:inset-0 after:z-0 focus-visible:outline-none"
          >
            {post.title}
          </Link>
        </h2>

        {/* 3. Description */}
        <p className="mt-1.5 line-clamp-3 text-[15px] text-muted">
          {post.description}
        </p>

        {/* 4. Media (first item only) */}
        <div className="relative mt-3 aspect-video overflow-hidden rounded-2xl border border-line bg-primary">
          {hasVisualMedia && firstMedia.resourceType === 'image' ? (
            <img
              src={firstMedia.url}
              alt={post.title}
              loading="lazy"
              onError={() => setMediaError(true)}
              className="h-full w-full object-cover"
            />
          ) : hasVisualMedia && firstMedia.resourceType === 'video' ? (
            <video
              src={firstMedia.url}
              preload="metadata"
              onError={() => setMediaError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-primary text-primary-foreground">
              <FeedTypeIcon type={post.type} className="h-12 w-12" />
            </div>
          )}

          <div className="absolute left-3 top-3">
            <Badge variant="alt" icon={<FeedTypeIcon type={post.type} />}>
              {POST_TYPE_LABELS[post.type]}
            </Badge>
          </div>
        </div>

        {/* 5. Tags */}
        {post.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <Badge key={tag} variant="soft">
                {formatTag(tag)}
              </Badge>
            ))}
          </div>
        )}

        {/* 6. Action row */}
        <div className="relative z-10 mt-3 flex flex-wrap items-center gap-2">
          <ActionButton
            icon={<MessageCircle />}
            label={`Komentar ${post.title}`}
            onClick={() => onComment(post._id)}
          />
          <ActionButton
            icon={<Share2 />}
            label={
              shareCount > 0
                ? `Bagikan ${post.title} (${formatCompactCount(shareCount)})`
                : `Bagikan ${post.title}`
            }
            count={shareCount > 0 ? shareCount : undefined}
            onClick={() => onShare(post._id)}
          />
          <ActionButton
            icon={<Heart />}
            label={
              likesCount > 0
                ? `Suka ${post.title} (${formatCompactCount(likesCount)})`
                : `Suka ${post.title}`
            }
            count={likesCount > 0 ? likesCount : undefined}
            pressed={isLiked}
            variant="solid"
            onClick={() => onToggleLike(post._id)}
          />
          <ActionButton
            icon={<Bookmark />}
            label={`Simpan ${post.title}`}
            pressed={isSaved}
            onClick={() => onToggleSave(post._id)}
            className="ml-auto"
          />
        </div>
      </div>
    </article>
  );
}

export function FeedPostSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex gap-3 border-b border-line px-4 py-3 animate-pulse"
    >
      <div className="h-[44px] w-[44px] shrink-0 rounded-full bg-soft" />
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="h-4 w-28 rounded-full bg-soft" />
          <div className="h-3.5 w-16 rounded-full bg-soft" />
        </div>
        <div className="h-5 w-3/4 rounded-md bg-soft" />
        <div className="h-4 w-full rounded-md bg-soft" />
        <div className="h-4 w-5/6 rounded-md bg-soft" />
        <div className="aspect-video w-full rounded-2xl bg-soft" />
        <div className="flex gap-2">
          <div className="h-[26px] w-14 rounded-full bg-soft" />
          <div className="h-[26px] w-14 rounded-full bg-soft" />
        </div>
        <div className="flex items-center gap-2 pt-1">
          <div className="h-[40px] w-[40px] rounded-full bg-soft" />
          <div className="h-[40px] w-16 rounded-full bg-soft" />
          <div className="h-[40px] w-16 rounded-full bg-soft" />
          <div className="ml-auto h-[40px] w-[40px] rounded-full bg-soft" />
        </div>
      </div>
    </div>
  );
}

