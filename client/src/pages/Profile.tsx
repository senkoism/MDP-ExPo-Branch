import { Bookmark, Compass, User as UserIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { LoginPrompt, type LoginPromptAction } from '../components/LoginPrompt';
import { PostItem } from '../components/PostItem';
import { ProfileHeader } from '../components/ProfileHeader';
import { ProfileTabs, type ProfileTabKey } from '../components/ProfileTabs';
import { RightRail } from '../components/RightRail';
import { Button } from '../components/ui/button';
import { useToast } from '../components/ui/toast';
import { useAuth } from '../context/AuthContext';
import { LIMITS, UI_STRINGS } from '../lib/constants';

export function Profile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    user,
    viewRole,
    users,
    posts,
    openEditComposer,
    toggleLike,
    toggleSave,
    incrementShare,
    deletePost,
    pinPost,
    unpinPost,
  } = useAuth();

  const [visibleCount, setVisibleCount] = useState<number>(LIMITS.pageSize);
  const [loginPrompt, setLoginPrompt] = useState<{
    action: LoginPromptAction;
    authorName?: string;
  } | null>(null);

  const profileUser = users.find((u) => u._id === id);

  const isOwner = Boolean(user && profileUser && user._id === profileUser._id);

  const availableTabs = useMemo<ProfileTabKey[]>(() => {
    if (!profileUser) return [];
    if (isOwner) {
      return profileUser.role === 'internal' ? ['posts', 'saved', 'collab'] : ['saved'];
    }
    return profileUser.role === 'internal' ? ['posts', 'collab'] : [];
  }, [profileUser, isOwner]);

  const [selectedTab, setSelectedTab] = useState<ProfileTabKey>('posts');
  const activeTab: ProfileTabKey = availableTabs.includes(selectedTab)
    ? selectedTab
    : (availableTabs[0] ?? 'posts');

  if (!profileUser) {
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

  const ownPosts = posts
    .filter((p) => p.authorId === profileUser._id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const pinnedPost = profileUser.pinnedPost
    ? ownPosts.find((p) => p._id === profileUser.pinnedPost)
    : undefined;

  const orderedOwnPosts = pinnedPost
    ? [pinnedPost, ...ownPosts.filter((p) => p._id !== pinnedPost._id)]
    : ownPosts;

  const savedPosts = isOwner
    ? posts.filter((p) => profileUser.savedPosts.includes(p._id))
    : [];

  const collabPosts = posts.filter(
    (p) =>
      p.authorId !== profileUser._id &&
      p.collaboratorIds.includes(profileUser._id)
  );

  const displayedPosts =
    activeTab === 'posts'
      ? orderedOwnPosts
      : activeTab === 'saved'
        ? savedPosts
        : collabPosts;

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
    const target = posts.find((p) => p._id === postId);
    const targetAuthor = target ? users.find((u) => u._id === target.authorId)?.name : undefined;
    requireAuthOr('share', targetAuthor, async () => {
      try {
        await navigator.clipboard.writeText(`${window.location.origin}/post/${postId}`);
        incrementShare(postId);
        showToast(UI_STRINGS.post.linkCopied);
      } catch {
        incrementShare(postId);
        showToast(UI_STRINGS.post.copyFailed);
      }
    });
  };

  const handleSave = (postId: string) => {
    const target = posts.find((p) => p._id === postId);
    const targetAuthor = target ? users.find((u) => u._id === target.authorId)?.name : undefined;
    requireAuthOr('save', targetAuthor, () => {
      toggleSave(postId);
      showToast(target?.savedByMe ? UI_STRINGS.post.unsavedToast : UI_STRINGS.post.savedToast);
    });
  };

  return (
    <div className="mx-auto max-w-[1200px]">
      <div className="shell-cols shell-cols--with-right">
        <section className="min-h-[calc(100dvh-56px)] min-[720px]:min-h-dvh min-[720px]:border-x min-[720px]:border-[var(--line)] -mx-5 min-[720px]:mx-0">
          <ProfileHeader
            profileUser={profileUser}
            isOwner={isOwner}
            postCount={ownPosts.length}
            collabCount={collabPosts.length}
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
                        isPinned={activeTab === 'posts' && profileUser.pinnedPost === post._id}
                        hasExistingPin={Boolean(user?.pinnedPost)}
                        onToggleLike={(pid) => {
                          const targetAuthor = users.find((u) => u._id === post.authorId)?.name;
                          requireAuthOr('like', targetAuthor, () => toggleLike(pid));
                        }}
                        onToggleSave={handleSave}
                        onShare={handleShare}
                        onComment={(pid) => {
                          const targetAuthor = users.find((u) => u._id === post.authorId)?.name;
                          requireAuthOr('comment', targetAuthor, () => navigate(`/post/${pid}`));
                        }}
                        onGuestDetail={
                          viewRole === 'guest'
                            ? (authorName) => setLoginPrompt({ action: 'detail', authorName })
                            : undefined
                        }
                        onEdit={openEditComposer}
                        onDelete={(pid) => {
                          deletePost(pid);
                          showToast(UI_STRINGS.post.deletedToast);
                        }}
                        onPin={(pid) => {
                          pinPost(pid);
                          showToast(UI_STRINGS.post.pinnedToast);
                        }}
                        onUnpin={() => {
                          unpinPost();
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
    </div>
  );
}

