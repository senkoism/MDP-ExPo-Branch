import type { ApiResponse } from '../types/api';
import type { User } from '../types/user';
import { apiClient } from './client';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  npm?: string;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthTokenData {
  token: string;
  user: User;
}

export async function registerApi(payload: RegisterPayload): Promise<{ email: string }> {
  const res = await apiClient.post<ApiResponse<{ email: string }>>('/auth/register', payload);
  return res.data.data ?? { email: payload.email };
}

export async function verifyOtpApi(payload: VerifyOtpPayload): Promise<AuthTokenData> {
  const res = await apiClient.post<ApiResponse<AuthTokenData>>('/auth/verify-otp', payload);
  if (!res.data.data) throw new Error(res.data.message || 'Verifikasi gagal');
  return res.data.data;
}

export async function resendOtpApi(email: string): Promise<void> {
  await apiClient.post<ApiResponse<unknown>>('/auth/resend-otp', { email });
}

export async function loginApi(payload: LoginPayload): Promise<AuthTokenData> {
  const res = await apiClient.post<ApiResponse<AuthTokenData>>('/auth/login', payload);
  if (!res.data.data) throw new Error(res.data.message || 'Login gagal');
  return res.data.data;
}

export async function meApi(): Promise<User> {
  const res = await apiClient.get<ApiResponse<{ user: User }>>('/auth/me');
  if (!res.data.data?.user) throw new Error('Gagal memuat profil');
  return res.data.data.user;
}

