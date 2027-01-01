import { Bookmark, Compass, User as UserIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { mapApiPost } from '../api/mappers';
import { getPostByIdApi, listSavedPostsApi } from '../api/posts';
import {
  getUserCollaborationsApi,
  getUserPostsApi,
  getUserProfileApi,
} from '../api/users';
import { CommentSheet } from '../components/CommentSheet';
import { EmptyState } from '../components/EmptyState';
import { LoginPrompt, type LoginPromptAction } from '../components/LoginPrompt';
import { PostItem, PostItemSkeleton } from '../components/PostItem';
import { ProfileHeader } from '../components/ProfileHeader';
import { ProfileTabs, type ProfileTabKey } from '../components/ProfileTabs';
import { RightRail } from '../components/RightRail';
import { Button } from '../components/ui/button';
import { useToast } from '../components/ui/toast';
import { useAuth } from '../context/AuthContext';
import { LIMITS, UI_STRINGS } from '../lib/constants';
import type { Post } from '../types/post';
import type { User } from '../types/user';

export function Profile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    user,
    viewRole,
    posts: contextPosts,
    upsertPeople,
    openEditComposer,
    toggleLike,
    toggleSave,
    incrementShare,
    deletePost,
    pinPost,
    unpinPost,
  } = useAuth();

  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [postCount, setPostCount] = useState(0);
  const [collabCount, setCollabCount] = useState(0);
  const [pinnedPostItem, setPinnedPostItem] = useState<Post | null>(null);
  const [ownPosts, setOwnPosts] = useState<Post[]>([]);
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const [collabPosts, setCollabPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState<number>(LIMITS.pageSize);
  const [loginPrompt, setLoginPrompt] = useState<{
    action: LoginPromptAction;
    authorName?: string;
  } | null>(null);
  const [commentSheetPostId, setCommentSheetPostId] = useState<string | null>(null);

  const isOwner = Boolean(user && id && user._id === id);

  const loadProfile = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const prof = await getUserProfileApi(id);
      const mappedUser: User = {
        _id: prof._id,
        name: prof.name,
        email: '',
        role: prof.role,
        prodi: prof.prodi,
        avatarUrl: prof.avatarUrl || undefined,
        bio: prof.bio || '',
        isVerified: true,
        savedPosts: [],
        pinnedPost: prof.pinnedPost ?? null,
        createdAt: prof.createdAt,
        updatedAt: prof.updatedAt,
      };
      setProfileUser(mappedUser);
      setPostCount(prof.postCount);
      setCollabCount(prof.collabCount);
      upsertPeople([mappedUser]);

      const [postsRes, collabsRes] = await Promise.all([
        getUserPostsApi(id, { page: 1, limit: 50 }),
        getUserCollaborationsApi(id, { page: 1, limit: 50 }),
      ]);

      const people: User[] = [];
      const mappedOwn: Post[] = [];
      for (const raw of postsRes.items) {
        const { post, people: p } = mapApiPost(raw);
        mappedOwn.push(post);
        people.push(...p);
      }
      const mappedCollab: Post[] = [];
      for (const raw of collabsRes.items) {
        const { post, people: p } = mapApiPost(raw);
        mappedCollab.push(post);
        people.push(...p);
      }

      if (prof.pinnedPost) {
        try {
          const rawPinned = await getPostByIdApi(prof.pinnedPost);
          const { post, people: p } = mapApiPost(rawPinned);
          setPinnedPostItem(post);
          people.push(...p);
        } catch {
          setPinnedPostItem(null);
        }
      } else {
        setPinnedPostItem(null);
      }

      if (user && user._id === id) {
        try {
          const savedRes = await listSavedPostsApi({ page: 1, limit: 50 });
          const mappedSaved: Post[] = [];
          for (const raw of savedRes.items) {
            const { post, people: p } = mapApiPost(raw);
            mappedSaved.push(post);
            people.push(...p);
          }
          setSavedPosts(mappedSaved);
        } catch {
          setSavedPosts([]);
        }
      } else {
        setSavedPosts([]);
      }

      upsertPeople(people);
      setOwnPosts(mappedOwn);
      setCollabPosts(mappedCollab);
    } catch {
      setProfileUser(null);
    } finally {
      setLoading(false);
    }
  }, [id, user, upsertPeople]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  // Keep local profile posts synced with contextPosts updates (like, save, edit, delete)
  const syncWithContext = useCallback(
    (list: Post[]) =>
      list
        .filter((item) => contextPosts.some((cp) => cp._id === item._id) || true)
        .map((item) => contextPosts.find((cp) => cp._id === item._id) ?? item),
    [contextPosts]
  );

  const effectiveProfileUser = isOwner && user ? user : profileUser;

  const availableTabs = useMemo<ProfileTabKey[]>(() => {
    if (!effectiveProfileUser) return [];
    if (isOwner) {
      return effectiveProfileUser.role === 'internal' ? ['posts', 'saved', 'collab'] : ['saved'];
    }
  return effectiveProfileUser.role === 'internal' ? ['posts', 'collab'] : [];
}, [effectiveProfileUser, isOwner]);

const [selectedTab, setSelectedTab] = useState<ProfileTabKey>('posts');
const activeTab: ProfileTabKey = availableTabs.includes(selectedTab)
  ? selectedTab
  : (availableTabs[0] ?? 'posts');

  if (loading && !effectiveProfileUser) {
    return (
      <div className="mx-auto max-w-[1200px]">
        <div className="shell-cols shell-cols--with-right">
          <section className="min-h-[calc(100dvh-56px)] min-[720px]:min-h-dvh min-[720px]:border-x min-[720px]:border-[var(--line)] -mx-5 min-[720px]:mx-0">
            <PostItemSkeleton />
            <PostItemSkeleton />
          </section>
          <div className="shell-right-rail">
            <RightRail />
          </div>
        </div>
      </div>
    );
  }

  if (!effectiveProfileUser) {
    return (
      <div className="mx-auto max-w-[600px] py-8">
        <EmptyState
          icon={<UserIcon />}
          title={UI_STRINGS.profile.notFoundTitle}
          description={UI_STRINGS.profile.notFoundDesc}
          actionLabel={UI_STRINGS.common.back}
          onAction={() => navigate('/')}
        />
      </div>
    );
  }

  const syncedOwn = syncWithContext(ownPosts);
  const syncedPinned = pinnedPostItem
    ? (contextPosts.find((cp) => cp._id === pinnedPostItem._id) ?? pinnedPostItem)
    : null;
  const orderedOwnPosts = syncedPinned
    ? [syncedPinned, ...syncedOwn.filter((p) => p._id !== syncedPinned._id)]
    : syncedOwn;

  const displayedPosts =
    activeTab === 'posts'
      ? orderedOwnPosts
      : activeTab === 'saved'
        ?syncWithContext(savedPosts)
        : syncWithContext(collabPosts);

  const visiblePosts = displayedPosts.slice(0, visibleCount);
  const hasMore = visibleCount < displayedPosts.length;

  const requireAuthOr = (
    actionType: LoginPromptAction,
    authorName: string | undefined,
    action: () => void
  ) => {
    if (viewRole === 'guest') {
      setLoginPrompt({ action: actionType, authorName });
      return;
    }
    action();
  };

  const handleShare = (postId: string) => {
      requireAuthOr('share', effectiveProfileUser.name, async () => {
        try {
          await navigator.clipboard.writeText(`${window.location.origin}/post/${postId}`);
          await incrementShare(postId);
          showToast(UI_STRINGS.post.linkCopied);
        } catch {
          await incrementShare(postId);
          showToast(UI_STRINGS.post.copyFailed);
        }
      });
    };

    const handleSave = (postId: string) => {
        requireAuthOr('save', effectiveProfileUser.name, async () => {
          const target = displayedPosts.find((p) => p._id === postId);
          const nextSaved = !(target?.savedByMe ?? false);
          await toggleSave(postId);
          showToast(nextSaved ? UI_STRINGS.post.savedToast : UI_STRINGS.post.unsavedToast);
        });
      };

      return (
        <div className="mx-auto max-w-[1200px]">
          <div className="shell-cols shell-cols--with-right">
            <section className="min-h-[calc(100dvh-56px)] min-[720px]:min-h-dvh min-[720px]:border-x min-[720px]:border-[var(--line)] -mx-5 min-[720px]:mx-0">
              <ProfileHeader
                profileUser={effectiveProfileUser}
                isOwner={isOwner}
                postCount={postCount}
                collabCount={collabCount}
              />

              {availableTabs.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    icon={<UserIcon />}
                    title={UI_STRINGS.profile.externalEmpty}
                    description={UI_STRINGS.rails.externalHeadline}
                  />
                </div>
              ) : (
                <>
                  <ProfileTabs
                    tabs={availableTabs}
                    activeTab={activeTab}
                    onChange={(tab) => {
                      setSelectedTab(tab);
                      setVisibleCount(LIMITS.pageSize);
                    }}
                  />

                  {visiblePosts.length === 0 ? (
                    <div className="p-5">
                      <EmptyState
                        icon={activeTab === 'saved' ? <Bookmark /> : <Compass />}
                        title={
                          activeTab === 'posts'
                            ? UI_STRINGS.profile.emptyPosts
                            : activeTab === 'saved'
                              ? UI_STRINGS.profile.emptySaved
                              : UI_STRINGS.profile.emptyCollab
                        }
                        description={UI_STRINGS.home.emptyDescription}
                      />
                    </div>
                  ) : (
                    <>
                      <div>
                        {visiblePosts.map((post) => (
                          <PostItem
                            key={post._id}
                            post={post}
                            isOwner={user?._id === post.authorId}
                            isInternalViewer={viewRole === 'internal'}
                            isPinned={
                              activeTab === 'posts' && effectiveProfileUser.pinnedPost === post._id
                            }
                            hasExistingPin={Boolean(user?.pinnedPost)}
                            onToggleLike={(pid) =>
                              requireAuthOr('like', effectiveProfileUser.name, () => void toggleLike(pid))
                            }
                            onToggleSave={handleSave}
                            onShare={handleShare}
                            onComment={(pid) =>
                              requireAuthOr('comment', effectiveProfileUser.name, () => {
                                if (window.matchMedia('(max-width: 719px)').matches) {
                                  setCommentSheetPostId(pid);
                                } else {
                                  navigate(`/post/${pid}`);
                                }
                              })
                            }
                            onGuestDetail={
                              viewRole === 'guest'
                                ? (authorName) => setLoginPrompt({ action: 'detail', authorName })
                                : undefined
                            }
                            onGuestReport={
                              viewRole === 'guest'
                                ? (authorName) => setLoginPrompt({ action: 'report', authorName })
                                : undefined
                            }
                            onEdit={openEditComposer}
                              onDelete = { async(pid) => {
                          await deletePost(pid);
                          setOwnPosts((prev) => prev.filter((p) => p._id !== pid));
                        showToast(UI_STRINGS.post.deletedToast);
                        }}
                          onPin = { async(pid) => {
                          await pinPost(pid);
                        await loadProfile();
                        showToast(UI_STRINGS.post.pinnedToast);
                        }}
                          onUnpin = { async() => {
                          await unpinPost(post._id);
                        await loadProfile();
                        showToast(UI_STRINGS.post.unpinnedToast);
                        }}
                      />
                    ))}
                      </div>

                      {hasMore && (
                        <div className="flex justify-center p-6">
                          <Button
                            variant="outline"
                            onClick={() => setVisibleCount((prev) => prev + LIMITS.pageSize)}
                          >
                            {UI_STRINGS.home.loadMore}
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </section>

            <div className="shell-right-rail">
              <RightRail />
            </div>
          </div>

          <LoginPrompt
            open={Boolean(loginPrompt)}
            action={loginPrompt?.action}
            authorName={loginPrompt?.authorName}
            onClose={() => setLoginPrompt(null)}
          />

          <CommentSheet
            open={Boolean(commentSheetPostId)}
            postId={commentSheetPostId}
            onClose={() => setCommentSheetPostId(null)}
            onCommentCountChange={(targetPostId, delta) => {
              const applyDelta = (list: Post[]) =>
                list.map((p) =>
                  p._id === targetPostId
                    ? { ...p, commentCount: Math.max(0, p.commentCount + delta) }
                    : p
                );
              setOwnPosts(applyDelta);
              setSavedPosts(applyDelta);
              setCollabPosts(applyDelta);
            }}
            onRequireLogin={() => {
              setCommentSheetPostId(null);
              setLoginPrompt({ action: 'comment', authorName: effectiveProfileUser.name });
            }}
          />
        </div>
      );
    }
