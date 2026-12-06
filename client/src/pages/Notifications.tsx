import { AlertCircle, Bell, CheckCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { UserAvatar } from '../components/UserAvatar';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import { useAuth } from '../context/AuthContext';
import { UI_STRINGS } from '../lib/constants';
import { formatRelativeTime } from '../lib/time';
import { cn } from '../lib/utils';

export function Notifications() {
  const { user, getUserById, notifications, markNotificationRead, markAllNotificationsRead } =
    useAuth();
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

  const userNotifications = notifications.filter((n) => n.recipientId === user._id);
  const hasUnread = userNotifications.some((n) => !n.isRead);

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
      <PageHeader
        title={UI_STRINGS.notifications.title}
        action={
          hasUnread ? (
            <Button
              variant="ghost"
              size="sm"
              aria-label={UI_STRINGS.notifications.markAllRead}
              title={UI_STRINGS.notifications.markAllRead}
              onClick={markAllNotificationsRead}
            >
              <CheckCheck className="h-4 w-4 shrink-0" />
              <span className="hidden min-[400px]:inline">
                {UI_STRINGS.notifications.markAllRead}
              </span>
            </Button>
          ) : undefined
        }
      />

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
                  {userNotifications.map((item) => {
                    const actor = getUserById(item.actorId);
                    const actorName = actor?.name ?? UI_STRINGS.common.guestName;
                    return (
                      <button
                        key={item._id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(item._id);
                          navigate(`/post/${item.post._id}`);
                        }}
                        className={cn(
                          'flex w-full items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4 text-left transition-colors duration-150 hover:bg-[var(--soft)] cursor-pointer',
                          !item.isRead && 'bg-[var(--soft)]'
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <UserAvatar
                            name={actorName}
                            avatarUrl={actor?.avatarUrl}
                            showStatus={!item.isRead}
                          />
                          <div className="min-w-0">
                            <p className="text-[15px] text-[var(--text)]">
                              <span className="font-semibold">{actorName}</span>{' '}
                              {getLabel(item.type)}{' '}
                              <span className="font-semibold text-[var(--hi)]">
                                {item.post.title}
                              </span>
                            </p>
                            <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                              {formatRelativeTime(item.createdAt)}
                            </p>
                          </div>
                        </div>

                {!item.isRead && (
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--hi)]"
                  />
                )}
              </button>
              );
          })}
            </div>
          )}
        </section>
      );
}
