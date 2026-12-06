import { Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { GuestPromptDialog } from '../components/GuestPromptDialog';
import { PostCard, PostCardSkeleton } from '../components/PostCard';
import { TagChip } from '../components/TagChip';
import { useAuth } from '../context/AuthContext';
import { PRODI_TAGS, UI_STRINGS } from '../lib/constants';
import { cn, formatTag } from '../lib/utils';
import type { ProdiTag } from '../types/user';

export function SearchPage() {
  const { user, posts, toggleLike } = useAuth();
  const [query, setQuery] = useState('');
  const [selectedProdi, setSelectedProdi] = useState<ProdiTag | null>(null);
  const [guestPromptOpen, setGuestPromptOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [isLoading] = useState(false);

  const filterContainerRef = useRef<HTMLDivElement>(null);
  const filterPillRef = useRef<HTMLButtonElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    return posts.filter((post) => {
      if (selectedProdi) {
        const tagKey = selectedProdi.toLowerCase();
        const hasProdi =
          post.tags.some((t) => t.toLowerCase() === tagKey) ||
          post.author.prodi === selectedProdi;
        if (!hasProdi) return false;
      }
      if (!q) return true;
      const inTitle = post.title.toLowerCase().includes(q);
      const inTags = post.tags.some((t) => t.toLowerCase().includes(q));
      return inTitle || inTags;
    });
  }, [posts, query, selectedProdi]);

  useEffect(() => {
    if (!filterOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFilterOpen(false);
        filterPillRef.current?.focus();
      }
    };

    const handlePointerDown = (e: MouseEvent) => {
      if (
        filterContainerRef.current &&
        !filterContainerRef.current.contains(e.target as Node)
      ) {
        setFilterOpen(false);
        filterPillRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [filterOpen]);

  const handleToggleLike = (postId: string) => {
    if (!user) {
      setGuestPromptOpen(true);
      return;
    }
    toggleLike(postId);
  };

  const handleSelectProdi = (prodi: ProdiTag | null) => {
    setSelectedProdi(prodi);
    setFilterOpen(false);
    filterPillRef.current?.focus();
  };

  return (
    <div className="bg-halftone -mx-5 -mt-6 min-h-[calc(100dvh-64px)] px-5 pt-4 pb-32 min-[720px]:pb-24">
      <div className="mx-auto flex max-w-[1040px] flex-col gap-5">
        {/* Sticky search input below Navbar */}
        <div className="sticky top-[64px] z-20 -mx-5 bg-[var(--bg)]/90 px-5 py-3 backdrop-blur-sm">
          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-4 flex items-center text-[var(--muted)]">
              <Search className="h-5 w-5" aria-hidden="true" />
            </span>
            <input
              id="search-input"
              type="search"
              aria-label={UI_STRINGS.search.title}
              placeholder={UI_STRINGS.search.placeholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-[46px] w-full rounded-full border-[3px] border-[var(--edge)] bg-[var(--surface)] pl-11 pr-4 text-[15px] text-[var(--text)] placeholder:text-[var(--muted)] transition-[border-color,box-shadow] duration-150 focus:border-[var(--ring)] focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_25%,transparent)] focus:outline-none"
            />
          </div>
          <p className="mt-2 text-[14px] font-medium text-[var(--muted)]">
            {UI_STRINGS.search.resultCount(results.length)}
          </p>
        </div>

        {/* Results masonry or loading/empty state */}
        {isLoading ? (
          <section
            aria-busy="true"
            className="columns-2 gap-[12px] min-[720px]:columns-3"
          >
            {['s1', 's2', 's3', 's4', 's5', 's6'].map((id) => (
              <div key={id} className="mb-[12px] break-inside-avoid">
                <PostCardSkeleton id={id} staggered />
              </div>
            ))}
          </section>
        ) : results.length === 0 ? (
          <EmptyState
            icon={<Search />}
            title={UI_STRINGS.search.emptyTitle}
            description={UI_STRINGS.search.emptyDescription}
          />
        ) : (
          <section className="columns-2 gap-[12px] min-[720px]:columns-3">
            {results.map((post) => (
              <div key={post._id} className="mb-[12px] break-inside-avoid">
                <PostCard
                  post={post}
                  isLiked={user ? post.likes.includes(user._id) : false}
                  onToggleLike={handleToggleLike}
                  staggered
                />
              </div>
            ))}
          </section>
        )}
      </div>

      {/* Floating filter pill */}
      <div
        ref={filterContainerRef}
        className="fixed right-5 bottom-[calc(96px+env(safe-area-inset-bottom))] z-30 flex flex-col items-end gap-2 min-[720px]:bottom-6"
      >
        {filterOpen && (
          <div
            role="group"
            aria-label={UI_STRINGS.search.filterLabel}
            className="flex flex-col items-end gap-2 rounded-[16px] border-[3px] border-[var(--edge)] bg-[var(--surface)] p-2.5 shadow-[var(--shadow)]"
          >
            <TagChip
              tag={UI_STRINGS.search.allFilter}
              selected={selectedProdi === null}
              onClick={() => handleSelectProdi(null)}
              raw
            />
            {PRODI_TAGS.map((prodi) => (
              <TagChip
                key={prodi}
                tag={prodi}
                selected={selectedProdi === prodi}
                onClick={() => handleSelectProdi(prodi)}
              />
            ))}
          </div>
        )}

        <button
          ref={filterPillRef}
          type="button"
          aria-expanded={filterOpen}
          aria-label={UI_STRINGS.search.filterLabel}
          onClick={() => setFilterOpen((prev) => !prev)}
          className={cn(
            'inline-flex h-[44px] items-center gap-2 rounded-full border-[3px] border-[var(--edge)] px-4 text-[14px] font-extrabold shadow-[var(--shadow)] transition-transform duration-150 active:scale-[0.97] cursor-pointer',
            selectedProdi
              ? 'bg-[var(--hi)] text-[var(--on-hi)]'
              : 'bg-[var(--surface)] text-[var(--text)]'
          )}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>
            {selectedProdi ? formatTag(selectedProdi) : UI_STRINGS.search.allFilter}
          </span>
        </button>
      </div>

      <GuestPromptDialog
        open={guestPromptOpen}
        onClose={() => setGuestPromptOpen(false)}
      />
    </div>
  );
}
