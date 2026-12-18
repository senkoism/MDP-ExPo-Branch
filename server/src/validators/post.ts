import { z } from 'zod';
import { VALID_PRODI_TAGS, type ProdiTag } from '../lib/prodi.js';

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;
const FREE_TAG_RE = /^[a-z0-9_]{1,24}$/;

function parseJsonArrayField(val: unknown): unknown {
  if (val === undefined || val === null || val === '') return [];
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return val;
    }
  }
  return val;
}

function isValidHttpUrl(value: string): boolean {
  if (value.length > 300) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const linksArraySchema = z.preprocess(
  parseJsonArrayField,
  z
    .array(
      z
        .string()
        .trim()
        .refine(isValidHttpUrl, 'Link harus berupa URL http atau https yang valid (maksimal 300 karakter)')
    )
    .max(3, 'Maksimal 3 link per postingan')
    .refine((arr) => new Set(arr).size === arr.length, 'Link tidak boleh duplikat')
);

const freeTagsArraySchema = z.preprocess(
  parseJsonArrayField,
  z
    .array(
      z
        .string()
        .trim()
        .transform((s) => s.replace(/^#+/, '').toLowerCase())
        .refine((s) => FREE_TAG_RE.test(s), 'Tag bebas hanya boleh huruf kecil, angka, dan garis bawah (maks 24 karakter)')
    )
    .max(5, 'Maksimal 5 tag bebas')
);

const manualProdiArraySchema = z.preprocess(
  parseJsonArrayField,
  z
    .array(
      z
        .string()
        .trim()
        .transform((s) => s.replace(/^#+/, '').toUpperCase())
        .refine(
          (s): s is ProdiTag => (VALID_PRODI_TAGS as readonly string[]).includes(s),
          'Kode prodi tidak valid'
        )
    )
    .max(6)
);

const collaboratorsArraySchema = z.preprocess(
  parseJsonArrayField,
  z
    .array(z.string().trim().regex(OBJECT_ID_RE, 'ID kolaborator tidak valid'))
    .max(20)
);

export const postBodySchema = z.object({
  title: z.string().trim().min(1, 'Judul wajib diisi').max(100, 'Judul maksimal 100 karakter'),
  description: z
    .string()
    .trim()
    .min(1, 'Deskripsi wajib diisi')
    .max(1000, 'Deskripsi maksimal 1000 karakter'),
  freeTags: freeTagsArraySchema.default([]),
  manualProdiTags: manualProdiArraySchema.default([]),
  links: linksArraySchema.default([]),
  collaborators: collaboratorsArraySchema.default([]),
});

export type PostBody = z.infer<typeof postBodySchema>;

export const postIdParamSchema = z.object({
  id: z.string().regex(OBJECT_ID_RE, 'ID postingan tidak valid'),
});

export const listPostsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(50).optional(),
  tags: z.string().trim().optional(),
});

export type ListPostsQuery = z.infer<typeof listPostsQuerySchema>;

export const searchPostsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(50).optional(),
  q: z.string().trim().max(100).optional(),
  tags: z.string().trim().optional(),
  type: z.preprocess(
    (val) => (val === '' ? undefined : val),
    z.enum(['app', 'photo', 'video', 'paper']).optional()
  ),
});

export type SearchPostsQuery = z.infer<typeof searchPostsQuerySchema>;

export const aiDraftBodySchema = z.object({
  context: z
    .string()
    .trim()
    .min(10, 'Ceritakan proyekmu minimal 10 karakter')
    .max(500, 'Ceritakan proyekmu maksimal 500 karakter'),
  title: z.string().trim().max(100).optional(),
  description: z.string().trim().max(1000).optional(),
});

export type AiDraftBody = z.infer<typeof aiDraftBodySchema>;

