import { z } from 'zod';
import { REPORT_REASONS } from '../models/Report.js';

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;

export const createCommentBodySchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Komentar wajib diisi')
    .max(1000, 'Komentar maksimal 1000 karakter'),
  replyToId: z.string().regex(OBJECT_ID_RE, 'ID komentar tidak valid').optional(),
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

export const reportBodySchema = z
  .object({
    reason: z.enum(REPORT_REASONS),
    details: z.string().trim().max(500, 'Keterangan maksimal 500 karakter').default(''),
  })
  .superRefine((data, ctx) => {
    if (data.reason === 'other' && data.details.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['details'],
        message: 'Keterangan wajib diisi untuk alasan Lainnya',
      });
    }
  });

export type ReportBody = z.infer<typeof reportBodySchema>;

