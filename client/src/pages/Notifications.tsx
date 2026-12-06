import { AlertCircle, Bell, Check } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { UserAvatar } from '../components/UserAvatar';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import { useAuth } from '../context/AuthContext';
import { UI_STRINGS } from '../lib/constants';
import { formatRelativeTime } from '../lib/time';
import { cn } from '../lib/utils';

export function Notifications() {
  const { user, notifications, markNotificationRead, markAllNotificationsRead } = useAuth();
  const navigate = useNavigate();
  const [isLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  if (!user) {
    return (
      <div className="mx-auto max-w-[600px] py-8">
        <EmptyState
          icon={<Bell />}
          title={UI_STRINGS.guestPrompt.title}
          description={UI_STRINGS.guestPrompt.description}
          actionLabel={UI_STRINGS.guestPrompt.login}
          onAction={() => navigate('/login')}
        />
      </div>
    );
  }

  const userNotifications = notifications.filter((n) => n.recipient === user._id);

  const getLabel = (type: 'like' | 'comment' | 'collab_invite') => {
    switch (type) {
      case 'like':
        return UI_STRINGS.notifications.liked;
      case 'comment':
        return UI_STRINGS.notifications.commented;
      case 'collab_invite':
        return UI_STRINGS.notifications.collabInvite;
    }
  };

  return (
    <section className="mx-auto min-h-[calc(100dvh-56px)] max-w-[600px] -mx-5 min-[720px]:mx-auto min-[720px]:min-h-dvh min-[720px]:border-x min-[720px]:border-[var(--line)]">
      <header className="sticky top-[56px] z-20 flex items-center justify-between border-b border-[var(--line)] bg-[var(--bg)] px-5 py-3 min-[720px]:top-0">
        <h1 className="font-heading text-[20px] font-bold text-[var(--text)]">
          {UI_STRINGS.notifications.title}
        </h1>
        {userNotifications.some((n) => !n.isRead) && (
          <Button variant="outline" size="sm" onClick={markAllNotificationsRead}>
            <Check className="h-4 w-4" />
            <span>{UI_STRINGS.notifications.markAllRead}</span>
          </Button>
        )}
      </header>

      {hasError ? (
        <div className="p-5">
          <EmptyState
            icon={<AlertCircle />}
            title={UI_STRINGS.notifications.errorTitle}
            description={UI_STRINGS.notifications.errorDescription}
            actionLabel={UI_STRINGS.common.retry}
            onAction={() => setHasError(false)}
          />
        </div>
      ) : isLoading ? (
        <div aria-busy="true">
          {['n1', 'n2', 'n3'].map((id) => (
            <div key={id} className="flex items-center gap-3 border-b border-[var(--line)] px-5 py-4">
              <Skeleton className="h-[44px] w-[44px] rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3.5 w-20" />
              </div>
            </div>
          ))}
        </div>
      ) : userNotifications.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={<Bell />}
            title={UI_STRINGS.notifications.emptyTitle}
            description={UI_STRINGS.notifications.emptyDescription}
          />
        </div>
      ) : (
        <div>
          {userNotifications.map((item) => (
            <div
              key={item._id}
              className={cn(
                'flex items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4',
                !item.isRead && 'bg-[var(--soft)]'
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar
                  name={item.actor.name}
                  avatarUrl={item.actor.avatarUrl}
                  showStatus={!item.isRead}
                />
                <div className="min-w-0">
                  <p className="text-[15px] text-[var(--text)]">
                    <Link
                      to={`/profile/${item.actor._id}`}
                      className="font-semibold hover:underline"
                    >
                      {item.actor.name}
                    </Link>{' '}
                    {getLabel(item.type)}{' '}
                    <Link
                      to={`/post/${item.post._id}`}
                      className="font-semibold text-[var(--hi)] hover:underline"
                    >
                      {item.post.title}
                    </Link>
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                    {formatRelativeTime(item.createdAt)}
                  </p>
                </div>
              </div>

              {!item.isRead && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => markNotificationRead(item._id)}
                >
                  {UI_STRINGS.notifications.markRead}
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

