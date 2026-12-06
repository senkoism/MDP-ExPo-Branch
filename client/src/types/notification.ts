import type { UserSummary } from './user';

export type NotificationType = 'like' | 'comment' | 'collab_invite';

export interface NotificationPostSummary {
  _id: string;
  title: string;
}

export interface Notification {
  _id: string;
  recipient: string;
  actor: UserSummary;
  type: NotificationType;
  post: NotificationPostSummary;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

