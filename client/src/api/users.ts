import type { ApiResponse, PaginatedData } from '../types/api';
import type { User } from '../types/user';
import { apiClient } from './client';
import type { ApiPerson, ApiPost, ApiProfileUser } from './mappers';

export async function searchInternalUsersApi(q: string): Promise<ApiPerson[]> {
  const res = await apiClient.get<ApiResponse<{ items: ApiPerson[] }>>('/users/search', {
    params: { q },
  });
  return res.data.data?.items ?? [];
}

export async function getUserProfileApi(id: string): Promise<ApiProfileUser> {
  const res = await apiClient.get<ApiResponse<ApiProfileUser>>(`/users/${id}`);
  if (!res.data.data) throw new Error('Profil tidak ditemukan');
  return res.data.data;
}

export async function getUserPostsApi(
  id: string,
  params: { page?: number; limit?: number } = {}
): Promise<PaginatedData<ApiPost>> {
  const res = await apiClient.get<ApiResponse<PaginatedData<ApiPost>>>(`/users/${id}/posts`, {
    params,
  });
  if (!res.data.data) throw new Error('Gagal memuat postingan');
  return res.data.data;
}

export async function getUserCollaborationsApi(
  id: string,
  params: { page?: number; limit?: number } = {}
): Promise<PaginatedData<ApiPost>> {
  const res = await apiClient.get<ApiResponse<PaginatedData<ApiPost>>>(
    `/users/${id}/collaborations`,
    { params }
  );
  if (!res.data.data) throw new Error('Gagal memuat kolaborasi');
  return res.data.data;
}

export async function updateMyProfileApi(payload: {
  name: string;
  bio: string;
  avatarFile?: File;
}): Promise<User> {
  const fd = new FormData();
  fd.append('name', payload.name);
  fd.append('bio', payload.bio);
  if (payload.avatarFile) {
    fd.append('avatar', payload.avatarFile);
  }
  const res = await apiClient.patch<ApiResponse<User>>('/users/me', fd);
  if (!res.data.data) throw new Error('Gagal menyimpan profil');
  return res.data.data;
}

