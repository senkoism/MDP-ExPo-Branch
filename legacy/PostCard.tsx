import { AppWindow, Bookmark, FileText, Heart, Image, MessageCircle, Share2, Video } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { POST_TYPE_LABELS } from '../lib/constants';
import { STRINGS } from '../lib/strings';
import { cn, formatTag } from '../lib/utils';
import type { Post, PostType } from '../types/post';
import { ActionButton } from './ActionButton';
import { UserAvatar } from './UserAvatar';
import { Badge } from './ui/badge';

export function PostTypeIcon({ type, className }: { type: PostType; className?: string }) {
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

const STAGGERED_ASPECTS = ['aspect-[4/3]', 'aspect-square', 'aspect-[3/4]'] as const;

function getStaggeredAspectClass(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return STAGGERED_ASPECTS[hash % STAGGERED_ASPECTS.length];
}

export interface PostCardProps {
  post: Post;
  isLiked: boolean;
  isSaved?: boolean;
  onToggleLike: (postId: string) => void;
  onToggleSave?: (postId: string) => void;
  onShare?: (postId: string) => void;
  onComment?: (postId: string) => void;
  staggered?: boolean;
}

export function PostCard({
  post,
  isLiked,
  isSaved = false,
  onToggleLike,
  onToggleSave,
  onShare,
  onComment,
  staggered = false,
}: PostCardProps) {
  const navigate = useNavigate();
  const coverImage = post.media.find((m) => m.resourceType === 'image');
  const visibleTags = post.tags.slice(0, 3);
  const remainingTagsCount = post.tags.length - visibleTags.length;

  return (
    <article className="card-zzz relative flex flex-col">
      {/* Media area 140px (or staggered on Search) */}
      <div
        className={cn(
          'relative w-full overflow-hidden bg-[var(--hi)]',
          staggered ? getStaggeredAspectClass(post._id) : 'h-[140px]'
        )}
      >
        {coverImage ? (
          <img
            src={coverImage.url}
            alt={post.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--on-hi)]">
            <PostTypeIcon type={post.type} className="h-12 w-12" />
          </div>
        )}

        <div className="absolute left-3 top-3">
          <Badge variant="alt" icon={<PostTypeIcon type={post.type} />}>
            {POST_TYPE_LABELS[post.type]}
          </Badge>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-2.5 px-4 pb-4">
        {/* Author row overlapping media edge */}
        <div className="relative z-10 -mt-4 flex items-end gap-2 border-b border-[var(--line)] pb-2.5">
          <UserAvatar
            name={post.author.name}
            avatarUrl={post.author.avatarUrl}
            size="sm"
            className="rounded-full ring-[3px] ring-[var(--surface)]"
          />
          <Link
            to={`/profile/${post.author._id}`}
            onClick={(e) => e.stopPropagation()}
            className="min-w-0 flex-1 truncate pt-4 text-[13px] font-bold text-[var(--muted)] hover:text-[var(--text)] hover:underline"
          >
            {post.author.name}
          </Link>
        </div>

        {/* Title (primary stretched link for full card) */}
        <h3 className="font-heading text-[20px] font-bold leading-snug text-[var(--text)] line-clamp-2">
          <Link
            to={`/post/${post._id}`}
            className="after:absolute after:inset-0 after:z-0 focus:outline-none"
          >
            {post.title}
          </Link>
        </h3>

        {/* Short description */}
        <p className="line-clamp-2 text-[14px] text-[var(--muted)]">
          {post.description}
        </p>

        {/* Tags */}
        {visibleTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {visibleTags.map((tag) => (
              <Badge key={tag} variant="soft">
                {formatTag(tag)}
              </Badge>
            ))}
            {remainingTagsCount > 0 && (
              <Badge variant="soft">+{remainingTagsCount}</Badge>
            )}
          </div>
        )}

        {/* Footer: four-action row */}
        <div className="relative z-10 mt-auto flex flex-wrap items-center gap-1.5 pt-1">
          <ActionButton
            icon={<Heart />}
            label={STRINGS.postCard.likeLabel(post.title)}
            count={post.likes.length}
            pressed={isLiked}
            variant="solid"
            onClick={() => onToggleLike(post._id)}
          />
          <ActionButton
            icon={<MessageCircle />}
            label={STRINGS.postCard.commentLabel(post.title)}
            count={post.commentCount ?? 0}
            onClick={() => {
              if (onComment) {
                onComment(post._id);
              } else {
                navigate(`/post/${post._id}`);
              }
            }}
          />
          <ActionButton
            icon={<Share2 />}
            label={STRINGS.postCard.shareLabel(post.title)}
            count={post.shareCount}
            onClick={() => {
              if (onShare) {
                onShare(post._id);
              } else {
                navigate(`/post/${post._id}`);
              }
            }}
          />
          <div className="flex-1" />
          <ActionButton
            icon={<Bookmark />}
            label={STRINGS.postCard.saveLabel(post.title)}
            pressed={isSaved}
            onClick={() => {
              if (onToggleSave) {
                onToggleSave(post._id);
              } else {
                navigate(`/post/${post._id}`);
              }
            }}
          />
        </div>
      </div>
    </article>
  );
}

export function PostCardSkeleton({
  id = 'skeleton',
  staggered = false,
}: {
  id?: string;
  staggered?: boolean;
}) {
  return (
    <div className="card-zzz flex flex-col animate-pulse" aria-hidden="true">
      <div
        className={cn(
          'w-full bg-[var(--soft)]',
          staggered ? getStaggeredAspectClass(id) : 'h-[140px]'
        )}
      />
      <div className="flex flex-col gap-2.5 px-4 pb-4">
        <div className="-mt-4 flex items-end gap-2 border-b border-[var(--line)] pb-2.5">
          <div className="h-8 w-8 rounded-full bg-[var(--soft)] ring-[3px] ring-[var(--surface)]" />
          <div className="h-3.5 w-24 rounded-full bg-[var(--soft)]" />
        </div>
        <div className="h-5 w-4/5 rounded-md bg-[var(--soft)]" />
        <div className="h-4 w-full rounded-md bg-[var(--soft)]" />
        <div className="flex gap-1.5">
          <div className="h-[26px] w-14 rounded-full bg-[var(--soft)]" />
          <div className="h-[26px] w-14 rounded-full bg-[var(--soft)]" />
        </div>
        <div className="flex items-center gap-1.5 pt-1">
          <div className="h-[40px] w-16 rounded-full bg-[var(--soft)]" />
          <div className="h-[40px] w-16 rounded-full bg-[var(--soft)]" />
          <div className="h-[40px] w-16 rounded-full bg-[var(--soft)]" />
          <div className="flex-1" />
          <div className="h-[40px] w-[40px] rounded-full bg-[var(--soft)]" />
        </div>
      </div>
    </div>
  );
}
