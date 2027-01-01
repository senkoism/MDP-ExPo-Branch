export interface Comment {
  _id: string;
  post: string;
  authorId: string;
  parentId: string | null;
  replyToId: string | null;
  text: string;
  replies: Comment[];
  createdAt: string;
  updatedAt: string;
}
