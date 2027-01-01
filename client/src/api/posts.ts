import type { ApiResponse, PaginatedData } from '../types/api';
import type { GitHubRepoInfo, PostType, ProdiTag } from '../types/post';
import { apiClient } from './client';
import type { ApiComment, ApiPost } from './mappers';

export interface ListPostsParams {
  page?: number;
  limit?: number;
  tags?: string;
}

export interface SearchPostsParams {
  page?: number;
  limit?: number;
  q?: string;
  tags?: string;
  type?: PostType;
}

export interface CreateOrUpdatePostPayload {
  title: string;
  description: string;
  freeTags: string[];
  manualProdiTags: ProdiTag[];
  links: string[];
  collaborators: string[];
  files?: File[];
}

export interface AiDraftPayload {
  context: string;
  title?: string;
  description?: string;
}

export interface AiDraftResponse {
  title: string;
  description: string;
  tags: string[];
}

function buildPostFormData(payload: CreateOrUpdatePostPayload): FormData {
  const fd = new FormData();
  fd.append('title', payload.title);
  fd.append('description', payload.description);
  fd.append('freeTags', JSON.stringify(payload.freeTags));
  fd.append('manualProdiTags', JSON.stringify(payload.manualProdiTags));
  fd.append('links', JSON.stringify(payload.links));
  fd.append('collaborators', JSON.stringify(payload.collaborators));
  for (const file of payload.files ?? []) {
    fd.append('media', file);
  }
  return fd;
}

export async function listPostsApi(params: ListPostsParams = {}): Promise<PaginatedData<ApiPost>> {
  const res = await apiClient.get<ApiResponse<PaginatedData<ApiPost>>>('/posts', { params });
  if (!res.data.data) throw new Error('Gagal memuat postingan');
  return res.data.data;
}

export async function searchPostsApi(params: SearchPostsParams = {}): Promise<PaginatedData<ApiPost>> {
  const res = await apiClient.get<ApiResponse<PaginatedData<ApiPost>>>('/posts/search', { params });
  if (!res.data.data) throw new Error('Gagal mencari postingan');
  return res.data.data;
}

export async function getPostByIdApi(id: string): Promise<ApiPost> {
  const res = await apiClient.get<ApiResponse<ApiPost>>(`/posts/${id}`);
  if (!res.data.data) throw new Error('Postingan tidak ditemukan');
  return res.data.data;
}

export async function createPostApi(payload: CreateOrUpdatePostPayload): Promise<ApiPost> {
  const fd = buildPostFormData(payload);
  const res = await apiClient.post<ApiResponse<ApiPost>>('/posts', fd);
  if (!res.data.data) throw new Error('Gagal membuat postingan');
  return res.data.data;
}

export async function updatePostApi(
  id: string,
  payload: Omit<CreateOrUpdatePostPayload, 'files'>
): Promise<ApiPost> {
  const res = await apiClient.patch<ApiResponse<ApiPost>>(`/posts/${id}`, {
    title: payload.title,
    description: payload.description,
    freeTags: payload.freeTags,
    manualProdiTags: payload.manualProdiTags,
    links: payload.links,
    collaborators: payload.collaborators,
  });
  if (!res.data.data) throw new Error('Gagal memperbarui postingan');
  return res.data.data;
}

export async function deletePostApi(id: string): Promise<void> {
  await apiClient.delete<ApiResponse<unknown>>(`/posts/${id}`);
}

export async function pinPostApi(id: string): Promise<{ pinnedPost: string }> {
  const res = await apiClient.post<ApiResponse<{ pinnedPost: string }>>(`/posts/${id}/pin`);
  if (!res.data.data) throw new Error('Gagal menyematkan postingan');
  return res.data.data;
}

export async function unpinPostApi(id: string): Promise<{ pinnedPost: null }> {
  const res = await apiClient.delete<ApiResponse<{ pinnedPost: null }>>(`/posts/${id}/pin`);
  return res.data.data ?? { pinnedPost: null };
}

export async function toggleLikeApi(
  id: string
): Promise<{ likedByMe: boolean; likeCount: number }> {
  const res = await apiClient.post<ApiResponse<{ likedByMe: boolean; likeCount: number }>>(
    `/posts/${id}/like`
  );
  if (!res.data.data) throw new Error('Gagal menyukai postingan');
  return res.data.data;
}

export async function sharePostApi(id: string): Promise<{ shareCount: number }> {
  const res = await apiClient.post<ApiResponse<{ shareCount: number }>>(`/posts/${id}/share`);
  if (!res.data.data) throw new Error('Gagal membagikan postingan');
  return res.data.data;
}

export async function toggleSaveApi(id: string): Promise<{ savedByMe: boolean }> {
  const res = await apiClient.post<ApiResponse<{ savedByMe: boolean }>>(`/posts/${id}/save`);
  if (!res.data.data) throw new Error('Gagal menyimpan postingan');
  return res.data.data;
}

export async function listSavedPostsApi(
  params: { page?: number; limit?: number } = {}
): Promise<PaginatedData<ApiPost>> {
  const res = await apiClient.get<ApiResponse<PaginatedData<ApiPost>>>('/saved', { params });
  if (!res.data.data) throw new Error('Gagal memuat postingan tersimpan');
  return res.data.data;
}

export async function listCommentsApi(
  postId: string,
  params: { page?: number; limit?: number } = {}
): Promise<PaginatedData<ApiComment>> {
  const res = await apiClient.get<ApiResponse<PaginatedData<ApiComment>>>(
    `/posts/${postId}/comments`,
    { params }
  );
  if (!res.data.data) throw new Error('Gagal memuat komentar');
  return res.data.data;
}

export async function createCommentApi(
  postId: string,
  text: string,
  replyToId?: string
): Promise<ApiComment> {
  const res = await apiClient.post<ApiResponse<ApiComment>>(`/posts/${postId}/comments`, {
    text,
    ...(replyToId ? { replyToId } : {}),
  });
  if (!res.data.data) throw new Error('Gagal mengirim komentar');
  return res.data.data;
}

export async function deleteCommentApi(commentId: string): Promise<void> {
  await apiClient.delete<ApiResponse<unknown>>(`/comments/${commentId}`);
}

export async function getPostRepoApi(postId: string): Promise<GitHubRepoInfo> {
  const res = await apiClient.get<ApiResponse<GitHubRepoInfo>>(`/posts/${postId}/repo`);
  if (!res.data.data) throw new Error('Info repo tidak tersedia');
  return res.data.data;
}

export async function generateAiDraftApi(payload: AiDraftPayload): Promise<AiDraftResponse> {
  const res = await apiClient.post<ApiResponse<AiDraftResponse>>('/posts/ai-draft', payload);
  if (!res.data.data) throw new Error('AI sedang tidak tersedia');
  return res.data.data;
}

export type ReportReason =
  | 'spam'
  | 'inappropriate'
  | 'harassment'
  | 'plagiarism'
  | 'malicious_link'
  | 'other';

export async function reportPostApi(
  id: string,
  payload: { reason: ReportReason; details?: string }
): Promise<void> {
  await apiClient.post<ApiResponse<unknown>>(`/posts/${id}/report`, payload);
}

