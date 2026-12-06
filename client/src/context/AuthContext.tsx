import { createContext, useContext, useState, type ReactNode } from 'react';
import {
  MOCK_COMMENTS,
  MOCK_NOTIFICATIONS,
  MOCK_POSTS,
  MOCK_USERS,
} from '../lib/mockData';
import { derivePostType } from '../lib/postType';
import { prodiFromNpm } from '../lib/prodi';
import { isInternalEmail } from '../lib/validators';
import type { Comment } from '../types/comment';
import type { Notification } from '../types/notification';
import type { Post, PostMedia, ViewRole } from '../types/post';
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
  getUserById: (id: string) => User | undefined;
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
  registerUser: (name: string, email: string, npm?: string) => void;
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
  updateProfile: (data: { name: string; bio: string; avatarUrl?: string }) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [currentUserId, setCurrentUserId] = useState<string | null>(MOCK_USERS[0]._id);
  const [posts, setPosts] = useState<Post[]>(MOCK_POSTS);
  const [comments, setComments] = useState<Comment[]>(MOCK_COMMENTS);
  const [notifications, setNotifications] = useState<Notification[]>(MOCK_NOTIFICATIONS);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);

  const getUserById = (id: string) => users.find((u) => u._id === id);

  const user = currentUserId ? getUserById(currentUserId) ?? null : null;
  const viewRole: ViewRole = user ? user.role : 'guest';

  const unreadCount = user
      ? notifications.filter((n) => n.recipientId === user._id && !n.isRead).length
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

  // Temporary dev switch for UI preview (removed in Phase 2)
  const setDevViewRole = (role: ViewRole) => {
    if (role === 'guest') {
      setCurrentUserId(null);
      return;
    }
    const found = users.find((u) => u.role === role);
    if (found) setCurrentUserId(found._id);
  };

    const loginWithEmail = (email: string) => {
      const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (found) {
        setCurrentUserId(found._id);
        return;
      }
      const isInternal = isInternalEmail(email);
      const defaultNpm = isInternal ? '2428240003' : undefined;
      const newUser: User = {
        _id: `u${Date.now()}`,
        name: email.split('@')[0] || 'Pengguna',
        email,
        role: isInternal ? 'internal' : 'external',
        npm: defaultNpm,
        prodi: prodiFromNpm(defaultNpm),
        isVerified: true,
        savedPosts: [],
        pinnedPost: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setUsers((prev) => [...prev, newUser]);
      setCurrentUserId(newUser._id);
    };

      const registerUser = (name: string, email: string, npm?: string) => {
        const isInternal = isInternalEmail(email);
        const cleanNpm = isInternal ? npm?.trim() : undefined;
        const newUser: User = {
          _id: `u${Date.now()}`,
          name,
          email,
          role: isInternal ? 'internal' : 'external',
          npm: cleanNpm,
          prodi: prodiFromNpm(cleanNpm),
          isVerified: true,
          savedPosts: [],
          pinnedPost: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        setUsers((prev) => [...prev, newUser]);
        setCurrentUserId(newUser._id);
      };

      const logout = () => setCurrentUserId(null);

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
        const nextSavedPosts = alreadySaved
          ? user.savedPosts.filter((id) => id !== postId)
          : [...user.savedPosts, postId];

          setUsers((prev) =>
            prev.map((u) => (u._id === user._id ? { ...u, savedPosts: nextSavedPosts } : u))
          );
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
            authorId: user._id,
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
            const validCollabIds = users
              .filter((u) => input.collaboratorIds.includes(u._id) && u.role === 'internal')
              .map((u) => u._id);

            const authorProdi = prodiFromNpm(user.npm);
            const mergedTags = authorProdi
              ? Array.from(new Set([authorProdi.toLowerCase(), ...input.tags])).slice(0, 5)
              : input.tags;

            const newPost: Post = {
              _id: `p${Date.now()}`,
              authorId: user._id,
              type: derivePostType({
                media: input.media,
                repoUrl: input.repoUrl,
                projectUrl: input.projectUrl,
              }),
              title: input.title,
              description: input.description,
              tags: mergedTags,
              media: input.media,
              repoUrl: input.repoUrl || undefined,
              projectUrl: input.projectUrl || undefined,
              collaboratorIds: validCollabIds,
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
              const validCollabIds = users
                .filter((u) => input.collaboratorIds.includes(u._id) && u.role === 'internal')
                .map((u) => u._id);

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
                    collaboratorIds: validCollabIds,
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
            };

          const pinPost = (postId: string) => {
            if (!user || user.role !== 'internal') return;
            setUsers((prev) =>
              prev.map((u) => (u._id === user._id ? { ...u, pinnedPost: postId } : u))
            );
          };

          const unpinPost = () => {
            if (!user) return;
            setUsers((prev) =>
              prev.map((u) => (u._id === user._id ? { ...u, pinnedPost: null } : u))
            );
          };

          const updateProfile = (data: {
            name: string;
            bio: string;
            avatarUrl?: string;
          }) => {
            if (!user) return;
            if (
              user.avatarUrl &&
              user.avatarUrl.startsWith('blob:') &&
              user.avatarUrl !== data.avatarUrl
            ) {
              URL.revokeObjectURL(user.avatarUrl);
            }

            setUsers((prev) =>
              prev.map((u) =>
                u._id === user._id
                  ? {
                    ...u,
                    name: data.name,
                    bio: data.bio,
                    avatarUrl: data.avatarUrl,
                    updatedAt: new Date().toISOString(),
                  }
                  : u
              )
            );
          };

          const markNotificationRead = (id: string) => {
            setNotifications((prev) =>
              prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
            );
          };

          const markAllNotificationsRead = () => {
            if (!user) return;
            setNotifications((prev) =>
              prev.map((n) => (n.recipientId === user._id ? { ...n, isRead: true } : n))
            );
          };

          return (
            <AuthContext.Provider
              value={{
                user,
                viewRole,
                users,
                getUserById,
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
