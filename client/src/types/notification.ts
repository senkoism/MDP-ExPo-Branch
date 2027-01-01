export type NotificationType = 'like' | 'comment' | 'reply' | 'collab_invite';

export interface NotificationPostSummary {
  _id: string;
  title: string;
}

export interface Notification {
  _id: string;
  recipientId: string;
  actorId: string;
  type: NotificationType;
  post: NotificationPostSummary;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}
