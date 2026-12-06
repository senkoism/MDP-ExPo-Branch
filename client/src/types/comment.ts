import type { UserSummary } from './user';

export interface Comment {
  _id: string;
  post: string;
  author: UserSummary;
  text: string;
  createdAt: string;
  updatedAt: string;
}

