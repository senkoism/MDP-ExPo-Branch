import type { ProdiTag, Role, ViewRole } from './user';

export type { ProdiTag, Role, ViewRole };

export type PostType = 'app' | 'photo' | 'video' | 'paper';

export interface PostMedia {
  url: string;
  publicId: string;
  resourceType: 'image' | 'video' | 'raw';
  width?: number;
  height?: number;
}

export interface GitHubRepoInfo {
  fullName: string;
  description: string | null;
  stars: number;
  forks: number;
  language: string | null;
  htmlUrl: string;
  updatedAt: string;
}

export interface Post {
  _id: string;
  authorId: string;
  type: PostType;
  title: string;
  description: string;
  tags: string[];
  manualProdiTags?: ProdiTag[];
  media: PostMedia[];
  links: string[];
  collaboratorIds: string[];
  likeCount: number;
  commentCount: number;
  shareCount: number;
  likedByMe: boolean;
  savedByMe: boolean;
  createdAt: string;
  updatedAt: string;
}
