import { z } from 'zod';

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;

export const userIdParamSchema = z.object({
  id: z.string().regex(OBJECT_ID_RE, 'ID pengguna tidak valid'),
});

export const updateProfileBodySchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi').max(60, 'Nama maksimal 60 karakter'),
  bio: z.string().trim().max(200, 'Bio maksimal 200 karakter').default(''),
});

export type UpdateProfileBody = z.infer<typeof updateProfileBodySchema>;

export const notificationIdParamSchema = z.object({
  id: z.string().regex(OBJECT_ID_RE, 'ID notifikasi tidak valid'),
});

export const searchUsersQuerySchema = z.object({
  q: z.string().trim().max(60).default(''),
});

export type SearchUsersQuery = z.infer<typeof searchUsersQuerySchema>;

