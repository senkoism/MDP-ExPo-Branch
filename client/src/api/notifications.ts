import type { ApiResponse, PaginatedData } from '../types/api';
import { apiClient } from './client';
import type { ApiNotification } from './mappers';

export interface NotificationListData extends PaginatedData<ApiNotification> {
  unreadCount: number;
}

export async function listNotificationsApi(
  params: { page?: number; limit?: number } = {}
): Promise<NotificationListData> {
  const res = await apiClient.get<ApiResponse<NotificationListData>>('/notifications', {
    params,
  });
  if (!res.data.data) throw new Error('Gagal memuat notifikasi');
  return res.data.data;
}

export async function markNotificationReadApi(id: string): Promise<ApiNotification> {
  const res = await apiClient.patch<ApiResponse<ApiNotification>>(`/notifications/${id}/read`);
  if (!res.data.data) throw new Error('Gagal menandai notifikasi');
  return res.data.data;
}

export async function markAllNotificationsReadApi(): Promise<void> {
  await apiClient.patch<ApiResponse<unknown>>('/notifications/read-all');
}

