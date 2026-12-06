export type Role = 'internal' | 'external';

export type ViewRole = Role | 'guest';

export type ProdiTag = 'SI' | 'TE' | 'DKV' | 'IF' | 'MJ' | 'AK';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  prodi?: ProdiTag;
  avatarUrl?: string;
  bio?: string;
  isVerified: boolean;
  savedPosts: string[];
  pinnedPost?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserSummary {
  _id: string;
  name: string;
  role: Role;
  prodi?: ProdiTag;
  avatarUrl?: string;
}
