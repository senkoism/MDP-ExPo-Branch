import {
createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  loginApi,
  meApi,
  registerApi,
  resendOtpApi,
  verifyOtpApi,
  type RegisterPayload,
} from '../api/auth';
import { getStoredToken, setStoredToken } from '../api/client';
import { mapApiNotification, mapApiPost } from '../api/mappers';
import {
  listNotificationsApi,
  markAllNotificationsReadApi,
  markNotificationReadApi,
} from '../api/notifications';
import {
  createPostApi,
  deletePostApi,
  listPostsApi,
  pinPostApi,
  sharePostApi,
  toggleLikeApi,
  toggleSaveApi,
  unpinPostApi,
  updatePostApi,
} from '../api/posts';
import { updateMyProfileApi } from '../api/users';
import type { Notification } from '../types/notification';
import type { Post, ProdiTag, ViewRole } from '../types/post';
import type { User } from '../types/user';

export interface ComposerPostInput {
  title: string;
  description: string;
  freeTags: string[];
  manualProdiTags: ProdiTag[];
  links: string[];
  collaboratorIds: string[];
  files?: File[];
}

interface AuthContextValue {
  user: User | null;
  authLoading: boolean;
  viewRole: ViewRole;
  users: User[];
  getUserById: (id: string) => User | undefined;
  upsertPeople: (people: User[]) => void;
  posts: Post[];
  postsLoading: boolean;
  postsError: boolean;
  reloadPosts: () => Promise<void>;
  notifications: Notification[];
  unreadCount: number;
  reloadNotifications: () => Promise<void>;
  composerOpen: boolean;
  editingPost: Post | null;
  openCreateComposer: () => void;
  openEditComposer: (post: Post) => void;
  closeComposer: () => void;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerAccount: (payload: RegisterPayload) => Promise<{ email: string }>;
  verifyOtpAccount: (email: string, otp: string) => Promise<void>;
  resendOtpAccount: (email: string) => Promise<void>;
  logout: () => void;
  toggleLike: (postId: string) => Promise<void>;
  toggleSave: (postId: string) => Promise<void>;
  incrementShare: (postId: string) => Promise<void>;
  createPost: (input: ComposerPostInput) => Promise<Post>;
  updatePost: (postId: string, input: ComposerPostInput) => Promise<Post>;
  deletePost: (postId: string) => Promise<void>;
  pinPost: (postId: string) => Promise<void>;
  unpinPost: (postId?: string) => Promise<void>;
  updateProfile: (data: { name: string; bio: string; avatarFile?: File }) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(Boolean(getStoredToken()));
  const [usersMap, setUsersMap] = useState<Record<string, User>>({});
  const [posts, setPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);

  const upsertPeople = useCallback((people: User[]) => {
    if (people.length === 0) return;
    setUsersMap((prev) => {
      const next = { ...prev };
      for (const person of people) {
        if (!person._id) continue;
        const existing = next[person._id];
        next[person._id] = existing
          ? {
            ...existing,
            name: person.name,
            avatarUrl: person.avatarUrl,
            prodi: person.prodi ?? existing.prodi,
          }
          : person;
      }
      return next;
    });
  }, []);

  const getUserById = useCallback(
    (id: string) => {
      if (user && user._id === id) return user;
      return usersMap[id];
    },
    [user, usersMap]
  );

  const reloadPosts = useCallback(async () => {
    setPostsLoading(true);
    setPostsError(false);
    try {
      const data = await listPostsApi({ page: 1, limit: 50 });
      const mapped: Post[] = [];
      const collectedPeople: User[] = [];
      for (const raw of data.items) {
        const { post, people } = mapApiPost(raw);
        mapped.push(post);
        collectedPeople.push(...people);
      }
      upsertPeople(collectedPeople);
      setPosts(mapped);
    } catch {
      setPostsError(true);
    } finally {
      setPostsLoading(false);
    }
  }, [upsertPeople]);

  const reloadNotifications = useCallback(async () => {
    if (!getStoredToken()) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const data = await listNotificationsApi({ page: 1, limit: 50 });
      const currentId = user?._id ?? '';
      const mapped: Notification[] = [];
      const people: User[] = [];
      for (const raw of data.items) {
        const { notification, person } = mapApiNotification(raw, currentId);
        mapped.push(notification);
        if (person) people.push(person);
      }
      upsertPeople(people);
      setNotifications(mapped);
      setUnreadCount(data.unreadCount);
    } catch {
      // Keep previous notifications on transient error
    }
  }, [upsertPeople, user?._id]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (getStoredToken()) {
        try {
          const current = await meApi();
          if (active) {
            setUser(current);
            upsertPeople([current]);
          }
        } catch {
          setStoredToken(null);
          if (active) setUser(null);
        }
      }
      if (active) setAuthLoading(false);
      await reloadPosts();
    };
    void init();
    return () => {
      active = false;
    };
  }, [reloadPosts, upsertPeople]);

  useEffect(() => {
    if (user) {
      void reloadNotifications();
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [user, reloadNotifications]);

  const viewRole: ViewRole = user ? user.role : 'guest';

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

    const loginWithEmail = async (email: string, password: string) => {
      const data = await loginApi({ email, password });
      setStoredToken(data.token);
      setUser(data.user);
      upsertPeople([data.user]);
      await reloadPosts();
    };

      const registerAccount = async (payload: RegisterPayload) => {
        return registerApi(payload);
      };

        const verifyOtpAccount = async (email: string, otp: string) => {
          const data = await verifyOtpApi({ email, otp });
          setStoredToken(data.token);
          setUser(data.user);
          upsertPeople([data.user]);
          await reloadPosts();
        };

          const resendOtpAccount = async (email: string) => {
            await resendOtpApi(email);
          };

            const logout = () => {
              setStoredToken(null);
              setUser(null);
              setNotifications([]);
              setUnreadCount(0);
              void reloadPosts();
            };

              const toggleLike = async (postId: string) => {
                const res = await toggleLikeApi(postId);
                setPosts((prev) =>
                  prev.map((post) =>
        post._id === postId
                      ? { ...post, likedByMe: res.likedByMe, likeCount: res.likeCount }
                      : post
                  )
                );
              };

                const toggleSave = async (postId: string) => {
                  const res = await toggleSaveApi(postId);
                  setPosts((prev) =>
      prev.map((post) => (post._id === postId ? { ...post, savedByMe: res.savedByMe } : post))
                  );
                  setUser((prev) => {
                    if (!prev) return prev;
                    const nextSaved = res.savedByMe
                      ? Array.from(new Set([...prev.savedPosts, postId]))
                      : prev.savedPosts.filter((id) => id !== postId);
                    return { ...prev, savedPosts: nextSaved };
                  });
                };

                  const incrementShare = async (postId: string) => {
                    const res = await sharePostApi(postId);
                    setPosts((prev) =>
                      prev.map((post) => (post._id === postId ? { ...post, shareCount: res.shareCount } : post))
                    );
                  };

                      const createPost = async (input: ComposerPostInput): Promise<Post> => {
                        const raw = await createPostApi({
                          title: input.title,
                          description: input.description,
                          freeTags: input.freeTags,
                          manualProdiTags: input.manualProdiTags,
                          links: input.links,
                          collaborators: input.collaboratorIds,
                          files: input.files,
                        });
                        const { post, people } = mapApiPost(raw);
                        upsertPeople(people);
                        setPosts((prev) => [post, ...prev]);
                        return post;
                      };

                        const updatePost = async (postId: string, input: ComposerPostInput): Promise<Post> => {
                          const raw = await updatePostApi(postId, {
                            title: input.title,
                            description: input.description,
                            freeTags: input.freeTags,
                            manualProdiTags: input.manualProdiTags,
                            links: input.links,
                          collaborators: input.collaboratorIds,
    });
                    const { post, people } = mapApiPost(raw);
                    upsertPeople(people);
                    setPosts((prev) => prev.map((p) => (p._id === postId ? post : p)));
                    return post;
                  };

                    const deletePost = async (postId: string) => {
                      await deletePostApi(postId);
                      setPosts((prev) => prev.filter((p) => p._id !== postId));
                      setNotifications((prev) => prev.filter((n) => n.post._id !== postId));
    setUser((prev) =>
                          prev
                            ? {
                              ...prev,
                              savedPosts: prev.savedPosts.filter((id) => id !== postId),
                              pinnedPost: prev.pinnedPost === postId ? null : prev.pinnedPost,
                            }
                            : prev
                        );
                    };

                      const pinPost = async (postId: string) => {
                        await pinPostApi(postId);
                        setUser((prev) => (prev ? { ...prev, pinnedPost: postId } : prev));
                      };

                        const unpinPost = async (postId?: string) => {
                          const targetId = postId ?? user?.pinnedPost;
                          if (!targetId) return;
                          await unpinPostApi(targetId);
                          setUser((prev) => (prev ? { ...prev, pinnedPost: null } : prev));
                        };

                          const updateProfile = async (data: { name: string; bio: string; avatarFile?: File }) => {
                            const updated = await updateMyProfileApi(data);
                            setUser(updated);
                            upsertPeople([updated]);
                          };

                            const markNotificationRead = async (id: string) => {
                              await markNotificationReadApi(id);
                              setNotifications((prev) => {
                                let wasUnread = false;
                                const next = prev.map((n) => {
                                  if (n._id === id) {
                                    if (!n.isRead) wasUnread = true;
                                    return { ...n, isRead: true };
                                  }
                                  return n;
                                });
                                if (wasUnread) {
                                  setUnreadCount((c) => Math.max(0, c - 1));
                                }
                                return next;
                              });
                            };

                              const markAllNotificationsRead = async () => {
                                await markAllNotificationsReadApi();
                                setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
                                setUnreadCount(0);
                              };

                              return (
                                <AuthContext.Provider
                                  value={{
                                    user,
                                    authLoading,
                                    viewRole,
                                    users: Object.values(usersMap),
                                    getUserById,
                                    upsertPeople,
                                    posts,
                                    postsLoading,
                                    postsError,
                                    reloadPosts,
                                    notifications,
                                    unreadCount,
                                    reloadNotifications,
                                    composerOpen,
                                    editingPost,
                                    openCreateComposer,
                                    openEditComposer,
                                    closeComposer,
                                    loginWithEmail,
                                    registerAccount,
                                    verifyOtpAccount,
                                    resendOtpAccount,
                                    logout,
                                    toggleLike,
                                    toggleSave,
                                    incrementShare,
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
