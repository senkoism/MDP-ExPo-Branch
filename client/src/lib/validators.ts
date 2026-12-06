import { z } from 'zod';
import { LIMITS, PRODI_TAGS } from './constants';

const githubRepoRegex = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/;
const tagRegex = /^[a-z0-9_]{1,24}$/;

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export const postSchema = z
  .object({
    type: z.enum(['app', 'photo', 'video', 'paper']),
    title: z
      .string()
      .trim()
      .min(1, 'Judul wajib diisi')
      .max(LIMITS.titleMax, `Judul maksimal ${LIMITS.titleMax} karakter`),
    description: z
      .string()
      .trim()
      .min(1, 'Deskripsi wajib diisi')
      .max(LIMITS.descriptionMax, `Deskripsi maksimal ${LIMITS.descriptionMax} karakter`),
    tags: z
      .array(z.string().regex(tagRegex, 'Tag hanya boleh huruf kecil, angka, dan _ (maks 24 karakter)'))
      .max(LIMITS.tagsMax, `Maksimal ${LIMITS.tagsMax} tag`),
    mediaCount: z.number().int().min(0).max(LIMITS.maxImages),
    repoUrl: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || githubRepoRegex.test(v), 'URL repo harus format https://github.com/owner/repo'),
    projectUrl: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || isValidHttpUrl(v), 'URL proyek harus diawali http:// atau https://'),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'photo' && (data.mediaCount < 1 || data.mediaCount > 4)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mediaCount'],
        message: 'Postingan Foto membutuhkan 1 hingga 4 gambar',
      });
    }
    if (data.type === 'video' && data.mediaCount !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mediaCount'],
        message: 'Postingan Video membutuhkan tepat 1 video',
      });
    }
    if (data.type === 'paper' && data.mediaCount !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mediaCount'],
        message: 'Postingan Paper membutuhkan tepat 1 file PDF',
      });
    }
    if (data.type === 'app' && data.mediaCount === 0 && !data.repoUrl && !data.projectUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['repoUrl'],
        message: 'Postingan App tanpa media wajib menyertakan URL repo GitHub atau URL proyek',
      });
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Masukkan email yang valid'),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter'),
});

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi').max(LIMITS.nameMax, `Nama maksimal ${LIMITS.nameMax} karakter`),
  email: z.string().trim().email('Masukkan email yang valid'),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter'),
});

export const verifyOtpSchema = z.object({
  otp: z.string().trim().regex(/^\d{6}$/, 'Kode OTP harus 6 digit angka'),
});

export const settingsProfileSchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi').max(LIMITS.nameMax, `Nama maksimal ${LIMITS.nameMax} karakter`),
  bio: z.string().trim().max(LIMITS.bioMax, `Bio maksimal ${LIMITS.bioMax} karakter`),
  prodi: z.enum(PRODI_TAGS).optional(),
  avatarUrl: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || isValidHttpUrl(v), 'URL avatar harus berupa tautan http/https yang valid'),
});

