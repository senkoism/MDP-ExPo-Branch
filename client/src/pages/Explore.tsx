import { AlertCircle, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { LoginPrompt } from '../components/LoginPrompt';
import { MasonryGrid } from '../components/MasonryGrid';
import { getPostTileAspect, PostTile } from '../components/PostTile';
import { TagChip } from '../components/TagChip';
import { Button } from '../components/ui/button';
import { SearchInput } from '../components/ui/input';
import { Skeleton } from '../components/ui/skeleton';
import { Tabs, type TabOption } from '../components/ui/tabs';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { LIMITS, POST_TYPES, PRODI_TAGS, UI_STRINGS } from '../lib/constants';
import type { PostType } from '../types/post';

type TypeFilter = 'all' | PostType;

const TYPE_TABS: readonly TabOption<TypeFilter>[] = [
  { value: 'all', label: UI_STRINGS.explore.allTypes },
  ...POST_TYPES,
];

export function Explore() {
  const { viewRole, posts, getUserById } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQ = searchParams.get('q') ?? '';
  const initialType = (searchParams.get('type') as TypeFilter | null) ?? 'all';
  const initialTags = (searchParams.get('tags') ?? '')
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  const [queryInput, setQueryInput] = useState(initialQ);
  const debouncedQuery = useDebounce(queryInput, 300);
  const [selectedType, setSelectedType] = useState<TypeFilter>(initialType);
  const [selectedTags, setSelectedTags] = useState<string[]>(initialTags);
  const [visibleCount, setVisibleCount] = useState<number>(LIMITS.pageSize);
  const [isLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [loginPrompt, setLoginPrompt] = useState<{ authorName?: string } | null>(null);

  // Sync URL params
  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedQuery.trim()) next.set('q', debouncedQuery.trim());
    if (selectedType !== 'all') next.set('type', selectedType);
    if (selectedTags.length > 0) next.set('tags', selectedTags.join(','));
    setSearchParams(next, { replace: true });
  }, [debouncedQuery, selectedType, selectedTags, setSearchParams]);

  const toggleTag = (prodi: string) => {
    const key = prodi.toLowerCase();
    setSelectedTags((prev) =>
      prev.includes(key) ? prev.filter((t) => t !== key) : [...prev, key]
    );
  };

  const hasActiveFilter =
    Boolean(debouncedQuery.trim()) || selectedType !== 'all' || selectedTags.length > 0;

  const filteredPosts = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase().replace(/^#/, '');
    const sorted = [...posts].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return sorted.filter((post) => {
      if (selectedType !== 'all' && post.type !== selectedType) return false;
      if (selectedTags.length > 0) {
        const matchesAny = selectedTags.some(
          (tag) =>
            post.tags.some((t) => t.toLowerCase() === tag) ||
            getUserById(post.authorId)?.prodi?.toLowerCase() === tag
        );
        if (!matchesAny) return false;
      }
      if (!q) return true;
      const inTitle = post.title.toLowerCase().includes(q);
      const inTags = post.tags.some((t) => t.toLowerCase().includes(q));
      return inTitle || inTags;
    });
  }, [posts, debouncedQuery, selectedType, selectedTags, getUserById]);

  const visiblePosts = filteredPosts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredPosts.length;

  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-4 py-4">
      {/* Centered search pill */}
      <div className="mx-auto w-full max-w-[640px]">
        <SearchInput
          id="explore-search"
          icon={<Search className="h-5 w-5" />}
          placeholder={UI_STRINGS.explore.placeholder}
          value={queryInput}
          onChange={(e) => setQueryInput(e.target.value)}
        />
      </div>

      {/* Type tabs + Prodi chips */}
      <div className="flex flex-wrap items-center gap-3">
        <Tabs
          options={TYPE_TABS}
          value={selectedType}
          onChange={setSelectedType}
          ariaLabel={UI_STRINGS.explore.typeFilterAria}
        />
        <div className="flex flex-wrap items-center gap-1.5">
          {PRODI_TAGS.map((prodi) => (
            <TagChip
              key={prodi}
              tag={prodi}
              selected={selectedTags.includes(prodi.toLowerCase())}
              onClick={() => toggleTag(prodi)}
            />
          ))}
        </div>
      </div>

      {/* Result count (only when query or filter is active) */}
      {hasActiveFilter && (
        <p className="text-[14px] font-medium text-[var(--muted)]">
          {UI_STRINGS.explore.resultCount(filteredPosts.length)}
        </p>
      )}

      {/* States & MasonryGrid */}
      {hasError ? (
        <EmptyState
          icon={<AlertCircle />}
          title={UI_STRINGS.explore.errorTitle}
          description={UI_STRINGS.explore.errorDescription}
          actionLabel={UI_STRINGS.explore.retry}
          onAction={() => setHasError(false)}
        />
      ) : isLoading ? (
        <div className="grid grid-cols-2 gap-2 min-[560px]:grid-cols-3 min-[900px]:grid-cols-4">
          {['e1', 'e2', 'e3', 'e4', 'e5', 'e6'].map((id) => (
            <Skeleton key={id} className="aspect-square w-full" />
          ))}
        </div>
      ) : visiblePosts.length === 0 ? (
        <EmptyState
          icon={<Search />}
          title={UI_STRINGS.explore.emptyTitle}
          description={UI_STRINGS.explore.emptyDescription}
        />
      ) : (
        <>
          <MasonryGrid
            items={visiblePosts}
            getKey={(p) => p._id}
            getAspect={getPostTileAspect}
            renderItem={(post) => (
              <PostTile
                post={post}
                onGuestClick={
                  viewRole === 'guest'
                    ? (clicked) =>
                      setLoginPrompt({ authorName: getUserById(clicked.authorId)?.name })
                    : undefined
                }
              />
            )}
          />

          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                onClick={() => setVisibleCount((prev) => prev + LIMITS.pageSize)}
              >
                {UI_STRINGS.explore.loadMore}
              </Button>
            </div>
          )}
        </>
      )}

      <LoginPrompt
        open={Boolean(loginPrompt)}
        action="detail"
        authorName={loginPrompt?.authorName}
        onClose={() => setLoginPrompt(null)}
      />
    </div>
  );
}

