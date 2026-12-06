import { Bell, Check } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { UserAvatar } from '../components/UserAvatar';
import { Button } from '../components/ui/button';
import { useAuth } from '../context/AuthContext';
import { UI_STRINGS } from '../lib/constants';
import { cn, formatRelativeDate } from '../lib/utils';

export function NotificationsPage() {
  const { user, notifications, markNotificationRead, markAllNotificationsRead } =
    useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <EmptyState
        icon={<Bell />}
        title={UI_STRINGS.guestPrompt.title}
        description={UI_STRINGS.guestPrompt.description}
        actionLabel={UI_STRINGS.guestPrompt.loginBtn}
        onAction={() => navigate('/login')}
      />
    );
  }

  const userNotifications = notifications.filter((n) => n.recipient === user._id);

  const getMessage = (type: 'like' | 'comment' | 'collab_invite') => {
    switch (type) {
      case 'like':
        return UI_STRINGS.notifications.likedYourPost;
      case 'comment':
        return UI_STRINGS.notifications.commentedYourPost;
      case 'collab_invite':
        return UI_STRINGS.notifications.invitedCollab;
    }
  };

  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-[26px] font-bold text-[var(--text)]">
          {UI_STRINGS.notifications.title}
        </h1>
        {userNotifications.some((n) => !n.isRead) && (
          <Button variant="outline" size="sm" onClick={markAllNotificationsRead}>
            <Check className="h-4 w-4" />
            <span>{UI_STRINGS.notifications.markAllRead}</span>
          </Button>
        )}
      </div>

      {userNotifications.length === 0 ? (
        <EmptyState
          icon={<Bell />}
          title={UI_STRINGS.notifications.emptyTitle}
          description={UI_STRINGS.notifications.emptyDescription}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {userNotifications.map((item) => (
            <div
              key={item._id}
              className={cn(
                'card-zzz flex items-center justify-between gap-4 p-4',
                !item.isRead && '!bg-[var(--soft)]'
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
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
                    {getMessage(item.type)}{' '}
                    <Link
                      to={`/post/${item.post._id}`}
                      className="font-semibold text-[var(--hi)] hover:underline"
                    >
                      {item.post.title}
                    </Link>
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                    {formatRelativeDate(item.createdAt)}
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
    </div>
  );
}

