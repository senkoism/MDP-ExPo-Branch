import { z } from 'zod';

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;

export const createCommentBodySchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Komentar wajib diisi')
    .max(1000, 'Komentar maksimal 1000 karakter'),
});

export type CreateCommentBody = z.infer<typeof createCommentBodySchema>;

export const commentIdParamSchema = z.object({
  id: z.string().regex(OBJECT_ID_RE, 'ID komentar tidak valid'),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(50).optional(),
});

export type PaginationQueryInput = z.infer<typeof paginationQuerySchema>;

