export type Role = 'internal' | 'external';

export type ViewRole = Role | 'guest';

export type ProdiTag = 'SI' | 'TE' | 'DKV' | 'IF' | 'MJ' | 'AK';

export interface StudentRosterEntry {
  name: string;
  npm: string;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  npm?: string;
  prodi?: ProdiTag;
  avatarUrl?: string;
  bio?: string;
  isVerified: boolean;
  savedPosts: string[];
  pinnedPost?: string | null;
  createdAt: string;
  updatedAt: string;
}
