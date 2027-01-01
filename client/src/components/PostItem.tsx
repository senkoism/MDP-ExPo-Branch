import {
  AppWindow,
  Bookmark,
  Ellipsis,
  FileText,
  Heart,
  Image,
  MessageCircle,
  Pin,
  Share2,
  Video,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { POST_TYPE_LABELS, UI_STRINGS } from '../lib/constants';
import { formatFullDate, formatRelativeTime } from '../lib/time';
import { cn, formatTag } from '../lib/utils';
import type { Post, PostType } from '../types/post';
import { ActionButton } from './ActionButton';
import { ConfirmDialog } from './ConfirmDialog';
import { LinkCard } from './LinkCard';
import { ReportDialog } from './ReportDialog';
import { UserAvatar } from './UserAvatar';
import { Badge } from './ui/badge';
import { Skeleton } from './ui/skeleton';

export function PostTypeIcon({ type, className }: { type: PostType; className?: string }) {
  switch (type) {
    case 'app':
      return <AppWindow className={className} />;
    case 'photo':
      return <Image className={className} />;
    case 'video':
      return <Video className={className} />;
    case 'paper':
      return <FileText className={className} />;
  }
}

export interface PostItemProps {
  post: Post;
  isOwner: boolean;
  isInternalViewer: boolean;
  isPinned?: boolean;
  hasExistingPin?: boolean;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onShare: (postId: string) => void;
  onComment: (postId: string) => void;
  onEdit?: (post: Post) => void;
  onDelete?: (postId: string) => void;
  onPin?: (postId: string) => void;
  onUnpin?: () => void;
  onGuestDetail?: (authorName: string) => void;
  onGuestReport?: (authorName: string) => void;
}

export function PostItem({
  post,
  isOwner,
  isInternalViewer,
  isPinned = false,
  hasExistingPin = false,
  onToggleLike,
  onToggleSave,
  onShare,
  onComment,
  onEdit,
  onDelete,
  onPin,
  onUnpin,
  onGuestDetail,
  onGuestReport,
}: PostItemProps) {
  const navigate = useNavigate();
  const { getUserById } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pinDialogOpen, setPinDialogOpen] = useState(false);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [mediaError, setMediaError] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const author = getUserById(post.authorId);
  const authorName = author?.name ?? UI_STRINGS.common.guestName;
  const authorProdi = author?.prodi;
  const authorAvatar = author?.avatarUrl;

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const images = post.media.filter((m) => m.resourceType === 'image');
  const video = post.media.find((m) => m.resourceType === 'video');
  const paper = post.media.find((m) => m.resourceType === 'raw');
  const showReadMore = post.description.length > 260;

  const handlePinAction = () => {
    setMenuOpen(false);
    if (isPinned) {
      onUnpin?.();
      return;
    }
    if (hasExistingPin) {
      setPinDialogOpen(true);
      return;
    }
    onPin?.(post._id);
  };

  return (
    <>
      <article
        onClick={() => {
          if (onGuestDetail) {
            onGuestDetail(authorName);
            return;
          }
          navigate(`/post/${post._id}`);
        }}
        className="relative flex gap-3 border-b border-[var(--line)] px-5 py-4 transition-colors duration-150 hover:bg-[var(--soft)] cursor-pointer"
      >
        <UserAvatar
          name={authorName}
          avatarUrl={authorAvatar}
          size="md"
        />

        <div className="min-w-0 flex-1">
          {/* Pinned label (profile only) */}
          {isPinned && (
            <div className="mb-1 flex items-center gap-1.5 text-[13px] font-medium text-[var(--muted)]">
              <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{UI_STRINGS.post.pinned}</span>
            </div>
          )}

          {/* Header line */}
          <div className="flex items-center gap-1.5 text-[15px]">
            <Link
              to={`/profile/${post.authorId}`}
              onClick={(e) => e.stopPropagation()}
              className="truncate font-semibold text-[var(--text)] hover:underline"
            >
              {authorName}
            </Link>
            {authorProdi && (
              <span className="shrink-0 text-[14px] text-[var(--muted)]">
                {formatTag(authorProdi)}
              </span>
            )}
            <span aria-hidden="true" className="text-[14px] text-[var(--muted)]">
              ·
            </span>
            <time
              dateTime={post.createdAt}
              title={formatFullDate(post.createdAt)}
              className="shrink-0 text-[14px] text-[var(--muted)]"
            >
              {formatRelativeTime(post.createdAt)}
            </time>

            <div
              ref={menuRef}
              className="relative ml-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label={UI_STRINGS.post.menuLabel}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
                className="grid h-11 w-11 -my-2 -mr-2 place-items-center rounded-[12px] text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--text)] cursor-pointer"
              >
                <Ellipsis className="h-4 w-4" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-10 z-20 flex min-w-[168px] flex-col gap-0 rounded-[12px] border border-[var(--line)] bg-[var(--surface)] p-1 shadow-[var(--shadow)]"
                >
                  {isOwner ? (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          onEdit?.(post);
                        }}
                        className="flex w-full items-center rounded-[8px] px-3 py-2 text-left text-[14px] font-medium text-[var(--text)] hover:bg-[var(--soft)] cursor-pointer"
                      >
                        {UI_STRINGS.post.edit}
                      </button>
                      {isInternalViewer && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handlePinAction}
                          className="flex w-full items-center rounded-[8px] px-3 py-2 text-left text-[14px] font-medium text-[var(--text)] hover:bg-[var(--soft)] cursor-pointer"
                        >
                          {isPinned ? UI_STRINGS.post.unpin : UI_STRINGS.post.pin}
                        </button>
                      )}
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          setDeleteDialogOpen(true);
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
                        setMenuOpen(false);
                        if (onGuestReport) {
                          onGuestReport(authorName);
                          return;
                        }
                        setReportDialogOpen(true);
                      }}
                      className="flex w-full items-center rounded-[8px] px-3 py-2 text-left text-[14px] font-medium text-[var(--text)] hover:bg-[var(--soft)] cursor-pointer"
                    >
                      {UI_STRINGS.post.report}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div >

          {/* Title */}
          < h2 className="mt-1 font-heading text-[20px] font-bold leading-[1.2] text-[var(--text)]" >
            <Link
              to={`/post/${post._id}`}
              onClick={(e) => {
                e.stopPropagation();
                if (onGuestDetail) {
                  e.preventDefault();
                  onGuestDetail(authorName);
                }
              }}
              className="hover:underline"
            >
              {post.title}
            </Link>
          </h2 >

          {/* Description */}
          < p className="mt-1.5 whitespace-pre-wrap text-[16px] leading-[1.55] text-[var(--text)] line-clamp-6" >
            {post.description}
          </p >
          {showReadMore && (
            <Link
              to={`/post/${post._id}`}
              onClick={(e) => {
                e.stopPropagation();
                if (onGuestDetail) {
                  e.preventDefault();
                  onGuestDetail(authorName);
                }
              }}
              className="mt-1 inline-block text-[14px] font-semibold text-[var(--hi)] hover:underline"
            >
              {UI_STRINGS.post.readMore}
            </Link>
          )
          }

          {/* Tags row: type Badge alt first, then Badge soft links */}
          <div className="mb-2.5 mt-2 flex flex-wrap gap-1.5">
            <Badge variant="alt" icon={<PostTypeIcon type={post.type} />}>
              {POST_TYPE_LABELS[post.type]}
            </Badge>
            {post.tags.map((tag) => (
              <Link
                key={tag}
                to={`/explore?tags=${encodeURIComponent(tag)}`}
                onClick={(e) => e.stopPropagation()}
                className="rounded-full"
              >
                <Badge variant="soft" className="hover:bg-[var(--hi)] hover:text-[var(--on-hi)]">
                  {formatTag(tag)}
                </Badge>
              </Link>
            ))}
          </div>

          {/* Media */}
          {
            images.length > 0 && !mediaError && (
              <div
                className={cn(
                  'mb-2.5 grid gap-1.5 overflow-hidden rounded-[16px] border border-[var(--line)]',
                  images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                )}
              >
                {images.slice(0, 4).map((img, idx) => (
                  <img
                    key={img.publicId || idx}
                    src={img.url}
                    alt={post.title}
                    loading="lazy"
                    onError={() => setMediaError(true)}
                    className={cn(
                      'w-full object-cover',
                      images.length === 1 ? 'max-h-[420px]' : 'h-[180px]'
                    )}
                  />
                ))}
              </div>
            )
          }

          {
            video && !mediaError && (
              <div
                className="mb-2.5 overflow-hidden rounded-[16px] border border-[var(--line)] bg-[var(--hi)]"
                onClick={(e) => e.stopPropagation()}
              >
                <video
                  src={video.url}
                  controls
                  preload="metadata"
                  onError={() => setMediaError(true)}
                  className="max-h-[420px] w-full object-cover"
                />
              </div>
            )
          }

          {
            paper && (
              <div className="mb-2.5">
                <LinkCard
                  kind="paper"
                  url={paper.url}
                  title={`${post.title}.pdf`}
                  subtitle={UI_STRINGS.post.pdfBadge}
                />
              </div>
            )
          }

          {
            (mediaError || (post.media.length === 0 && post.type !== 'app')) && (
              <div className="mb-2.5 flex h-[200px] items-center justify-center rounded-[16px] border border-[var(--line)] bg-[var(--hi)] text-[var(--on-hi)]">
                <PostTypeIcon type={post.type} className="h-12 w-12" />
              </div>
            )
          }

          {/* LinkCards */}
          {
            post.links.map((url) => (
              <div key={url} className="mb-2">
                <LinkCard url={url} />
              </div>
            ))
          }

          {/* Action row (ActionButton bare) */}
          <div className="mt-1 flex items-center gap-1">
            <ActionButton
              variant="bare"
              icon={<MessageCircle />}
              label={UI_STRINGS.post.commentAria(post.title)}
              count={post.commentCount}
              onClick={() => onComment(post._id)}
            />
            <ActionButton
              variant="bare"
              icon={<Heart />}
              label={UI_STRINGS.post.likeAria(post.title)}
              count={post.likeCount}
              pressed={post.likedByMe}
              onClick={() => onToggleLike(post._id)}
            />
            <ActionButton
              variant="bare"
              icon={<Share2 />}
              label={UI_STRINGS.post.shareAria(post.title)}
              count={post.shareCount}
              onClick={() => onShare(post._id)}
            />
            <ActionButton
              variant="bare"
              icon={<Bookmark />}
              label={UI_STRINGS.post.saveAria(post.title)}
              pressed={post.savedByMe}
              onClick={() => onToggleSave(post._id)}
              className="ml-auto"
            />
          </div>
        </div >
      </article >

      <ConfirmDialog
        open={deleteDialogOpen}
        title={UI_STRINGS.post.deleteTitle}
        description={UI_STRINGS.post.deleteDesc}
        onNo={() => setDeleteDialogOpen(false)}
        onYes={() => {
          setDeleteDialogOpen(false);
          onDelete?.(post._id);
        }}
      />

      <ConfirmDialog
        open={pinDialogOpen}
        title={UI_STRINGS.post.pinReplaceTitle}
        description={UI_STRINGS.post.pinReplaceDesc}
        onNo={() => setPinDialogOpen(false)}
        onYes={() => {
          setPinDialogOpen(false);
          onPin?.(post._id);
        }}
      />

      <ReportDialog
        postId={post._id}
        open={reportDialogOpen}
        onClose={() => setReportDialogOpen(false)}
      />
    </>
  );
}

export function PostItemSkeleton() {
  return (
    <div aria-hidden="true" className="flex gap-3 border-b border-[var(--line)] px-5 py-4">
      <Skeleton className="h-[44px] w-[44px] shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex gap-2">
          <Skeleton className="h-4 w-28 rounded-full" />
          <Skeleton className="h-4 w-16 rounded-full" />
        </div>
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <div className="flex gap-2">
          <Skeleton className="h-[26px] w-16 rounded-full" />
          <Skeleton className="h-[26px] w-16 rounded-full" />
        </div>
      </div>
    </div>
  );
}
