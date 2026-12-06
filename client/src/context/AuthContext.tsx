import { createContext, useContext, useState, type ReactNode } from 'react';
import {
  MOCK_COMMENTS,
  MOCK_NOTIFICATIONS,
  MOCK_POSTS,
  MOCK_USERS,
} from '../lib/mockData';
import { derivePostType } from '../lib/postType';
import type { Comment } from '../types/comment';
import type { Notification } from '../types/notification';
import type { Post, PostMedia, ProdiTag, ViewRole } from '../types/post';
import type { User } from '../types/user';

export interface ComposerPostInput {
  title: string;
  description: string;
  tags: string[];
  repoUrl?: string;
  projectUrl?: string;
  collaboratorIds: string[];
  media: PostMedia[];
}

interface AuthContextValue {
  user: User | null;
  viewRole: ViewRole;
  users: User[];
  posts: Post[];
  comments: Comment[];
  notifications: Notification[];
  unreadCount: number;
  composerOpen: boolean;
  editingPost: Post | null;
  openCreateComposer: () => void;
  openEditComposer: (post: Post) => void;
  closeComposer: () => void;
  setDevViewRole: (role: ViewRole) => void;
  loginWithEmail: (email: string) => void;
  registerUser: (name: string, email: string) => void;
  logout: () => void;
  toggleLike: (postId: string) => void;
  toggleSave: (postId: string) => void;
  incrementShare: (postId: string) => void;
  addComment: (postId: string, text: string) => void;
  deleteComment: (commentId: string) => void;
  createPost: (input: ComposerPostInput) => Post;
  updatePost: (postId: string, input: ComposerPostInput) => void;
  deletePost: (postId: string) => void;
  pinPost: (postId: string) => void;
  unpinPost: () => void;
  updateProfile: (data: { name: string; bio: string; prodi?: ProdiTag; avatarUrl?: string }) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [user, setUser] = useState<User | null>(MOCK_USERS[0]);
  const [posts, setPosts] = useState<Post[]>(MOCK_POSTS);
  const [comments, setComments] = useState<Comment[]>(MOCK_COMMENTS);
  const [notifications, setNotifications] = useState<Notification[]>(MOCK_NOTIFICATIONS);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);

  const viewRole: ViewRole = user ? user.role : 'guest';

  const unreadCount = user
    ? notifications.filter((n) => n.recipient === user._id && !n.isRead).length
    : 0;

    const openCreateComposer = () => {
      setEditingPost(null);
      setComposerOpen(true);
    };

    const openEditComposer = (post: Post) => {
      setEditingPost(post);
      setComposerOpen(true);
    };

    const closeComposer = () => {
      setComposerOpen(false);
      setEditingPost(null);
    };

    // Temporary dev switch for Phase 1 UI preview (removed in Phase 2)
    const setDevViewRole = (role: ViewRole) => {
      if (role === 'guest') {
        setUser(null);
        return;
      }
      const found = users.find((u) => u.role === role);
      if (found) setUser(found);
    };

    const loginWithEmail = (email: string) => {
      const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (found) {
        setUser(found);
        return;
      }
      const isInternal = email.toLowerCase().endsWith('.mdp.ac.id');
      const newUser: User = {
        _id: `u${Date.now()}`,
        name: email.split('@')[0] || 'Pengguna',
        email,
        role: isInternal ? 'internal' : 'external',
        prodi: isInternal ? 'IF' : undefined,
        isVerified: true,
        savedPosts: [],
        pinnedPost: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setUsers((prev) => [...prev, newUser]);
      setUser(newUser);
    };

    const registerUser = (name: string, email: string) => {
      const isInternal = email.toLowerCase().endsWith('.mdp.ac.id');
      const newUser: User = {
        _id: `u${Date.now()}`,
        name,
        email,
        role: isInternal ? 'internal' : 'external',
        prodi: isInternal ? 'IF' : undefined,
        isVerified: true,
        savedPosts: [],
        pinnedPost: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setUsers((prev) => [...prev, newUser]);
      setUser(newUser);
    };

    const logout = () => setUser(null);

    const toggleLike = (postId: string) => {
      if (!user) return;
      setPosts((prev) =>
        prev.map((post) => {
          if (post._id !== postId) return post;
          const nextLiked = !post.likedByMe;
          return {
            ...post,
            likedByMe: nextLiked,
            likeCount: Math.max(0, post.likeCount + (nextLiked ? 1 : -1)),
          };
        })
      );
    };

    const toggleSave = (postId: string) => {
      if (!user) return;
      const alreadySaved = user.savedPosts.includes(postId);
      const updatedUser: User = {
        ...user,
        savedPosts: alreadySaved
          ? user.savedPosts.filter((id) => id !== postId)
          : [...user.savedPosts, postId],
      };
      setUser(updatedUser);
      setUsers((prev) => prev.map((u) => (u._id === user._id ? updatedUser : u)));
      setPosts((prev) =>
        prev.map((p) => (p._id === postId ? { ...p, savedByMe: !alreadySaved } : p))
      );
    };

    const incrementShare = (postId: string) => {
      setPosts((prev) =>
        prev.map((post) =>
          post._id === postId ? { ...post, shareCount: post.shareCount + 1 } : post
        )
      );
    };

    const addComment = (postId: string, text: string) => {
      if (!user) return;
      const now = new Date().toISOString();
      const newComment: Comment = {
        _id: `c${Date.now()}`,
        post: postId,
        author: {
          _id: user._id,
          name: user.name,
          role: user.role,
          prodi: user.prodi,
          avatarUrl: user.avatarUrl,
        },
        text,
        createdAt: now,
        updatedAt: now,
      };
      setComments((prev) => [...prev, newComment]);
      setPosts((prev) =>
        prev.map((p) =>
        p._id === postId ? { ...p, commentCount: p.commentCount + 1 } : p
        )
      );
    };

    const deleteComment = (commentId: string) => {
      const target = comments.find((c) => c._id === commentId);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
      if (target) {
        setPosts((prev) =>
          prev.map((p) =>
            p._id === target.post
                ? { ...p, commentCount: Math.max(0, p.commentCount - 1) }
                : p
        )
        );
      }
    };

      const createPost = (input: ComposerPostInput): Post => {
        if (!user) {
          throw new Error('User must be logged in');
        }
        const now = new Date().toISOString();
        const collaborators = users
          .filter((u) => input.collaboratorIds.includes(u._id) && u.role === 'internal')
          .map((u) => ({
            _id: u._id,
            name: u.name,
            role: u.role,
            prodi: u.prodi,
            avatarUrl: u.avatarUrl,
          }));

        const newPost: Post = {
          _id: `p${Date.now()}`,
          author: {
            _id: user._id,
            name: user.name,
            role: user.role,
            prodi: user.prodi,
            avatarUrl: user.avatarUrl,
          },
          type: derivePostType({
            media: input.media,
            repoUrl: input.repoUrl,
            projectUrl: input.projectUrl,
          }),
          title: input.title,
          description: input.description,
          tags: input.tags,
          media: input.media,
          repoUrl: input.repoUrl || undefined,
          projectUrl: input.projectUrl || undefined,
          collaborators,
          likeCount: 0,
          commentCount: 0,
          shareCount: 0,
          likedByMe: false,
          savedByMe: false,
          createdAt: now,
          updatedAt: now,
        };
        setPosts((prev) => [newPost, ...prev]);
        return newPost;
      };

        const updatePost = (postId: string, input: ComposerPostInput) => {
          const collaborators = users
            .filter((u) => input.collaboratorIds.includes(u._id) && u.role === 'internal')
            .map((u) => ({
              _id: u._id,
              name: u.name,
              role: u.role,
              prodi: u.prodi,
              avatarUrl: u.avatarUrl,
            }));

          setPosts((prev) =>
            prev.map((p) =>
              p._id === postId
                ? {
                  ...p,
                  type: derivePostType({
                    media: p.media,
                    repoUrl: input.repoUrl,
                    projectUrl: input.projectUrl,
                  }),
                  title: input.title,
                  description: input.description,
                  tags: input.tags,
                  repoUrl: input.repoUrl || undefined,
                  projectUrl: input.projectUrl || undefined,
                  collaborators,
                  updatedAt: new Date().toISOString(),
                }
                : p
            )
          );
        };

        const deletePost = (postId: string) => {
          setPosts((prev) => prev.filter((p) => p._id !== postId));
          setComments((prev) => prev.filter((c) => c.post !== postId));
          setNotifications((prev) => prev.filter((n) => n.post._id !== postId));
          setUsers((prev) =>
            prev.map((u) => ({
              ...u,
              savedPosts: u.savedPosts.filter((id) => id !== postId),
              pinnedPost: u.pinnedPost === postId ? null : u.pinnedPost,
            }))
          );
          if (user) {
            setUser({
              ...user,
              savedPosts: user.savedPosts.filter((id) => id !== postId),
              pinnedPost: user.pinnedPost === postId ? null : user.pinnedPost,
            });
          }
        };

        const pinPost = (postId: string) => {
          if (!user || user.role !== 'internal') return;
          const updated = { ...user, pinnedPost: postId };
          setUser(updated);
          setUsers((prev) => prev.map((u) => (u._id === user._id ? updated : u)));
        };

        const unpinPost = () => {
          if (!user) return;
          const updated = { ...user, pinnedPost: null };
          setUser(updated);
          setUsers((prev) => prev.map((u) => (u._id === user._id ? updated : u)));
        };

        const updateProfile = (data: {
          name: string;
          bio: string;
          prodi?: ProdiTag;
          avatarUrl?: string;
        }) => {
          if (!user) return;
          const updated: User = {
            ...user,
            name: data.name,
            bio: data.bio,
            prodi: user.role === 'internal' ? data.prodi : undefined,
            avatarUrl: data.avatarUrl,
            updatedAt: new Date().toISOString(),
          };
          setUser(updated);
          setUsers((prev) => prev.map((u) => (u._id === user._id ? updated : u)));
        };

        const markNotificationRead = (id: string) => {
          setNotifications((prev) =>
            prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
          );
        };

        const markAllNotificationsRead = () => {
          if (!user) return;
          setNotifications((prev) =>
            prev.map((n) => (n.recipient === user._id ? { ...n, isRead: true } : n))
          );
        };

        return (
          <AuthContext.Provider
            value={{
              user,
              viewRole,
              users,
              posts,
              comments,
              notifications,
              unreadCount,
              composerOpen,
              editingPost,
              openCreateComposer,
              openEditComposer,
              closeComposer,
              setDevViewRole,
              loginWithEmail,
              registerUser,
              logout,
              toggleLike,
              toggleSave,
              incrementShare,
              addComment,
              deleteComment,
              createPost,
              updatePost,
              deletePost,
              pinPost,
              unpinPost,
              updateProfile,
              markNotificationRead,
              markAllNotificationsRead,
            }}
          >
            {children}
          </AuthContext.Provider>
        );
      }

      export function useAuth(): AuthContextValue {
        const ctx = useContext(AuthContext);
        if (!ctx) {
          throw new Error('useAuth must be used within AuthProvider');
        }
        return ctx;
      }
