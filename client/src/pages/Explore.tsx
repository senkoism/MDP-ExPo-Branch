import { AlertCircle, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { mapApiPost } from '../api/mappers';
import { searchPostsApi } from '../api/posts';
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
import type { Post, PostType } from '../types/post';
import type { User } from '../types/user';

type TypeFilter = 'all' | PostType;

const TYPE_TABS: readonly TabOption<TypeFilter>[] = [
  { value: 'all', label: UI_STRINGS.explore.allTypes },
  ...POST_TYPES,
];

export function Explore() {
  const { viewRole, getUserById, upsertPeople } = useAuth();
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
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Post[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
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

  const fetchExplore = useCallback(
    async (targetPage: number, append: boolean) => {
      setIsLoading(true);
      setHasError(false);
      try {
        const res = await searchPostsApi({
          page: targetPage,
          limit: LIMITS.pageSize,
          q: debouncedQuery.trim() || undefined,
          type: selectedType === 'all' ? undefined : selectedType,
          tags: selectedTags.length > 0 ? selectedTags.join(',') : undefined,
        });
        const mapped: Post[] = [];
        const people: User[] = [];
        for (const raw of res.items) {
          const { post, people: pList } = mapApiPost(raw);
          mapped.push(post);
          people.push(...pList);
        }
        upsertPeople(people);
        setItems((prev) => (append ? [...prev, ...mapped] : mapped));
        setTotal(res.total);
      } catch {
        setHasError(true);
      } finally {
        setIsLoading(false);
      }
    },
    [debouncedQuery, selectedType, selectedTags, upsertPeople]
  );

  useEffect(() => {
    setPage(1);
    void fetchExplore(1, false);
  }, [fetchExplore]);

  const toggleTag = (prodi: string) => {
    const key = prodi.toLowerCase();
    setSelectedTags((prev) =>
      prev.includes(key) ? prev.filter((t) => t !== key) : [...prev, key]
    );
  };

  const hasActiveFilter =
    Boolean(debouncedQuery.trim()) || selectedType !== 'all' || selectedTags.length > 0;

    const hasMore = items.length < total;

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
          {UI_STRINGS.explore.resultCount(total)}
        </p>
      )}

      {/* States & MasonryGrid */}
      {hasError ? (
        <EmptyState
          icon={<AlertCircle />}
          title={UI_STRINGS.explore.errorTitle}
          description={UI_STRINGS.explore.errorDescription}
          actionLabel={UI_STRINGS.explore.retry}
          onAction={() => void fetchExplore(1, false)}
        />
      ): isLoading && items.length === 0 ? (
      <div className="grid grid-cols-2 gap-2 min-[560px]:grid-cols-3 min-[900px]:grid-cols-4">
        {['e1', 'e2', 'e3', 'e4', 'e5', 'e6'].map((id) => (
          <Skeleton key={id} className="aspect-square w-full" />
        ))}
      </div>
      ) : items.length === 0 ? (
      <EmptyState
        icon={<Search />}
        title={UI_STRINGS.explore.emptyTitle}
        description={UI_STRINGS.explore.emptyDescription}
      />
      ) : (
      <>
        <MasonryGrid
          items={items}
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
              disabled={isLoading}
              onClick={() => {
                const nextPage = page + 1;
                setPage(nextPage);
                void fetchExplore(nextPage, true);
              }}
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
