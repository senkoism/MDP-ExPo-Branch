import { Bookmark } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { PostCard } from '../components/PostCard';
import { useAuth } from '../context/AuthContext';
import { UI_STRINGS } from '../lib/constants';

export function SavedPage() {
  const { user, posts, toggleLike } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <EmptyState
        icon={<Bookmark />}
        title={UI_STRINGS.guestPrompt.title}
        description={UI_STRINGS.guestPrompt.description}
        actionLabel={UI_STRINGS.guestPrompt.loginBtn}
        onAction={() => navigate('/login')}
      />
    );
  }

  const savedPosts = posts.filter((p) => user.savedPosts.includes(p._id));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-[26px] font-bold text-[var(--text)]">
          {UI_STRINGS.saved.title}
        </h1>
        <p className="mt-1 text-[15px] text-[var(--muted)]">
          {UI_STRINGS.saved.subtitle}
        </p>
      </div>

      {savedPosts.length === 0 ? (
        <EmptyState
          icon={<Bookmark />}
          title={UI_STRINGS.saved.emptyTitle}
          description={UI_STRINGS.saved.emptyDescription}
          actionLabel={UI_STRINGS.saved.exploreBtn}
          onAction={() => navigate('/')}
        />
      ) : (
        <section className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
          {savedPosts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              isLiked={post.likes.includes(user._id)}
              onToggleLike={toggleLike}
            />
          ))}
        </section>
      )}
    </div>
  );
}

