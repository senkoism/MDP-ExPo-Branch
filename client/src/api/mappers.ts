import type { Comment } from '../types/comment';
import type { Notification, NotificationType } from '../types/notification';
import type { Post, PostMedia, PostType, ProdiTag } from '../types/post';
import type { User } from '../types/user';

export interface ApiPerson {
  _id: string | null;
  name: string;
  avatarUrl?: string;
  prodi?: ProdiTag;
}

export interface ApiPost {
  _id: string;
  author: ApiPerson;
  type: PostType;
  title: string;
  description: string;
  tags: string[];
  manualProdiTags?: ProdiTag[];
  media: PostMedia[];
  links: string[];
  collaborators: ApiPerson[];
  likeCount: number;
  commentCount: number;
  shareCount: number;
  likedByMe: boolean;
  savedByMe: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiComment {
  _id: string;
  post: string;
  author: ApiPerson;
  parent?: string | null;
  replyTo?: ApiPerson | null;
  replies?: ApiComment[];
  text: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiNotification {
  _id: string;
  actor: ApiPerson;
  type: NotificationType;
  post: { _id: string | null; title: string };
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiProfileUser {
  _id: string;
  name: string;
  role: 'internal' | 'external';
  prodi?: ProdiTag;
  avatarUrl?: string;
  bio?: string;
  pinnedPost?: string | null;
  postCount: number;
  collabCount: number;
  createdAt: string;
  updatedAt: string;
}

export function personToUserSummary(person: ApiPerson): User | null {
  if (!person._id) return null;
  return {
    _id: person._id,
    name: person.name,
    email: '',
    role: person.prodi ? 'internal' : 'external',
    prodi: person.prodi,
    avatarUrl: person.avatarUrl || undefined,
    isVerified: true,
    savedPosts: [],
    pinnedPost: null,
    createdAt: '',
    updatedAt: '',
  };
}

export function mapApiPost(apiPost: ApiPost): { post: Post; people: User[] } {
  const people: User[] = [];
  const authorUser = personToUserSummary(apiPost.author);
  if (authorUser) people.push(authorUser);

  const collabIds: string[] = [];
  for (const collab of apiPost.collaborators || []) {
    const collabUser = personToUserSummary(collab);
    if (collabUser) {
      people.push(collabUser);
      collabIds.push(collabUser._id);
    }
  }

  return {
    post: {
      _id: apiPost._id,
      authorId: apiPost.author._id ?? '',
      type: apiPost.type,
      title: apiPost.title,
      description: apiPost.description,
      tags: apiPost.tags ?? [],
      manualProdiTags: apiPost.manualProdiTags ?? [],
      media: apiPost.media ?? [],
      links: apiPost.links ?? [],
      collaboratorIds: collabIds,
      likeCount: apiPost.likeCount ?? 0,
      commentCount: apiPost.commentCount ?? 0,
      shareCount: apiPost.shareCount ?? 0,
      likedByMe: Boolean(apiPost.likedByMe),
      savedByMe: Boolean(apiPost.savedByMe),
      createdAt: apiPost.createdAt,
      updatedAt: apiPost.updatedAt,
    },
    people,
  };
}

export function mapApiComment(apiComment: ApiComment): { comment: Comment; people: User[] } {
  const people: User[] = [];
  const authorPerson = personToUserSummary(apiComment.author);
  if (authorPerson) people.push(authorPerson);

  const replyToPerson = apiComment.replyTo ? personToUserSummary(apiComment.replyTo) : null;
  if (replyToPerson) people.push(replyToPerson);

  const mappedReplies: Comment[] = [];
  for (const rawReply of apiComment.replies ?? []) {
    const { comment: rep, people: repPeople } = mapApiComment(rawReply);
    mappedReplies.push(rep);
    people.push(...repPeople);
  }

  return {
    comment: {
      _id: apiComment._id,
      post: apiComment.post,
      authorId: apiComment.author._id ?? '',
      parentId: apiComment.parent ?? null,
      replyToId: apiComment.replyTo?._id ?? null,
      text: apiComment.text,
      replies: mappedReplies,
      createdAt: apiComment.createdAt,
      updatedAt: apiComment.updatedAt,
    },
    people,
  };
}

export function mapApiNotification(
  apiNotif: ApiNotification,
  recipientId: string
): { notification: Notification; person: User | null } {
  const person = personToUserSummary(apiNotif.actor);
  return {
    notification: {
      _id: apiNotif._id,
      recipientId,
      actorId: apiNotif.actor._id ?? '',
      type: apiNotif.type,
      post: {
        _id: apiNotif.post._id ?? '',
        title: apiNotif.post.title ?? '',
      },
      isRead: apiNotif.isRead,
      createdAt: apiNotif.createdAt,
      updatedAt: apiNotif.updatedAt,
    },
    person,
  };
}

