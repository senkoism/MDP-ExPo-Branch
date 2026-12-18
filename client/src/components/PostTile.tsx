import { AppWindow, FileText, Heart, Images, MessageCircle, Play } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatCompactCount } from '../lib/time';
import type { Post } from '../types/post';
import { Badge } from './ui/badge';

export function getPostTileAspect(post: Post): number {
  const firstImage = post.media.find((m) => m.resourceType === 'image');
  if (firstImage && firstImage.width && firstImage.height && firstImage.height > 0) {
    const ratio = firstImage.width / firstImage.height;
    return Math.min(1.5, Math.max(0.6, ratio));
  }
  if (post.type === 'paper') return 0.75;
  return 1;
}

export function PostTile({
  post,
  onGuestClick,
}: {
  post: Post;
  onGuestClick?: (post: Post) => void;
}) {
  const [imgError, setImgError] = useState(false);

  const firstImage = post.media.find((m) => m.resourceType === 'image');
  const firstVideo = post.media.find((m) => m.resourceType === 'video');
  const videoPoster = firstVideo ? firstVideo.url.replace(/\.[^/.]+$/, '.jpg') : undefined;
  const coverUrl = !imgError ? (firstImage?.url ?? videoPoster) : undefined;
  const aspect = getPostTileAspect(post);

  const cornerIcon =
    post.type === 'video' ? (
      <Play className="h-3.5 w-3.5" />
    ) : post.media.filter((m) => m.resourceType === 'image').length >= 2 ? (
      <Images className="h-3.5 w-3.5" />
    ) : post.type === 'paper' ? (
      <FileText className="h-3.5 w-3.5" />
    ) : post.type === 'app' ? (
      <AppWindow className="h-3.5 w-3.5" />
    ) : null;

  return (
    <Link
      to={`/post/${post._id}`}
      aria-label={post.title}
      onClick={(e) => {
        if (onGuestClick) {
          e.preventDefault();
          onGuestClick(post);
        }
      }}
      style={{ aspectRatio: String(aspect) }}
      className="group relative flex flex-col justify-center overflow-hidden rounded-[12px] bg-[var(--hi)] text-[var(--on-hi)]"
    >
      {coverUrl ? (
        <img
          src={coverUrl}
          alt={post.title}
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center">
          {post.type === 'paper' ? (
            <FileText className="h-12 w-12 shrink-0" />
          ) : (
            <AppWindow className="h-12 w-12 shrink-0" />
          )}
          <span className="font-heading text-[20px] font-bold leading-tight line-clamp-4">
            {post.title}
          </span>
        </div>
      )}

      {cornerIcon && (
        <span className="absolute right-2 top-2">
          <Badge variant="alt" className="px-1.5" icon={cornerIcon} />
        </span>
      )}

      {/* Desktop hover / focus-visible overlay */}
      <div className="pointer-events-none absolute inset-0 hidden flex-col justify-end gap-1 bg-[color-mix(in_srgb,var(--bg)_85%,transparent)] p-3 text-[var(--text)] opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 min-[720px]:flex">
        <p className="font-heading text-[16px] font-bold leading-tight line-clamp-2">
          {post.title}
        </p>
        <div className="flex items-center gap-3 text-[14px] font-medium">
          <span className="inline-flex items-center gap-1">
            <Heart className="h-4 w-4" />
            {formatCompactCount(post.likeCount)}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageCircle className="h-4 w-4" />
            {formatCompactCount(post.commentCount)}
          </span>
        </div>
      </div>
    </Link>
  );
}

