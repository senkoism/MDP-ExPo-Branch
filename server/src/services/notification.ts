import type { Types } from 'mongoose';
import { Notification } from '../models/Notification.js';

export async function createLikeNotification(
  recipientId: Types.ObjectId,
  actorId: Types.ObjectId,
  postId: Types.ObjectId
): Promise<void> {
  if (String(recipientId) === String(actorId)) return;

  const existing = await Notification.exists({
    recipient: recipientId,
    actor: actorId,
    type: 'like',
    post: postId,
  });
  if (existing) return;

  await Notification.create({
    recipient: recipientId,
    actor: actorId,
    type: 'like',
    post: postId,
  });
}

export async function createCommentNotification(
  recipientId: Types.ObjectId,
  actorId: Types.ObjectId,
  postId: Types.ObjectId
): Promise<void> {
  if (String(recipientId) === String(actorId)) return;

  await Notification.create({
    recipient: recipientId,
    actor: actorId,
    type: 'comment',
    post: postId,
  });
}

export async function createReplyNotification(
  recipientId: Types.ObjectId,
  actorId: Types.ObjectId,
  postId: Types.ObjectId
): Promise<void> {
  if (String(recipientId) === String(actorId)) return;

  await Notification.create({
    recipient: recipientId,
    actor: actorId,
    type: 'reply',
    post: postId,
  });
}

export async function createCollabNotifications(
  recipientIds: Types.ObjectId[],
  actorId: Types.ObjectId,
  postId: Types.ObjectId
): Promise<void> {
  const targets = recipientIds.filter((rid) => String(rid) !== String(actorId));
  if (targets.length === 0) return;

  await Notification.insertMany(
    targets.map((recipient) => ({
      recipient,
      actor: actorId,
      type: 'collab_invite' as const,
      post: postId,
    }))
  );
}

