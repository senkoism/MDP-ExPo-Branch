import { z } from 'zod';
import { LIMITS } from './constants';
import { mockStudents } from './mockData';

const githubRepoRegex = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/;
const tagRegex = /^[a-z0-9_]{1,24}$/;

export function isGitHubRepoUrl(value: string): boolean {
  return githubRepoRegex.test(value.trim());
}

export function isInternalEmail(email: string): boolean {
  const lower = email.trim().toLowerCase();
  return lower.endsWith('@mhs.mdp.ac.id') || lower.endsWith('@mdp.ac.id');
}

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
    mediaKinds: z.array(z.enum(['image', 'video', 'raw'])).max(LIMITS.maxImages),
    links: z
      .array(
        z
          .string()
          .trim()
          .min(1, 'Link tidak boleh kosong')
          .max(300, 'Link maksimal 300 karakter')
          .refine(isValidHttpUrl, 'Link harus diawali http:// atau https://')
      )
      .max(3, 'Maksimal 3 link')
      .refine((arr) => new Set(arr).size === arr.length, 'Link tidak boleh duplikat'),
  })
  .superRefine((data, ctx) => {
    const hasMedia = data.mediaKinds.length > 0;
    const hasLinks = data.links.length > 0;

    if (!hasMedia && !hasLinks) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mediaKinds'],
        message: 'Postingan membutuhkan minimal satu lampiran atau link',
      });
    }

    if (hasMedia) {
      const uniqueKinds = new Set(data.mediaKinds);
      if (uniqueKinds.size > 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['mediaKinds'],
          message: 'Satu jenis lampiran per postingan',
        });
      }
      const kind = data.mediaKinds[0];
      if (kind === 'video' && data.mediaKinds.length !== 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['mediaKinds'],
          message: 'Maksimal 1 video per postingan',
        });
      }
      if (kind === 'raw' && data.mediaKinds.length !== 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['mediaKinds'],
          message: 'Maksimal 1 PDF per postingan',
        });
      }
      if (kind === 'image' && data.mediaKinds.length > LIMITS.maxImages) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['mediaKinds'],
          message: `Maksimal ${LIMITS.maxImages} gambar per postingan`,
        });
      }
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Masukkan email yang valid'),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter'),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Nama wajib diisi')
      .max(LIMITS.nameMax, `Nama maksimal ${LIMITS.nameMax} karakter`),
    email: z.string().trim().email('Masukkan email yang valid'),
    npm: z.string().trim().optional(),
    password: z.string().min(8, 'Kata sandi minimal 8 karakter'),
  })
  .superRefine((data, ctx) => {
    if (isInternalEmail(data.email)) {
      const npm = data.npm?.trim() ?? '';
      const existsInRoster = mockStudents.some((s) => s.npm === npm);
      if (!/^\d{10}$/.test(npm) || !existsInRoster) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['npm'],
          message: 'NPM harus 10 digit dan terdaftar di data mahasiswa MDP',
        });
      }
    }
  });

export const verifyOtpSchema = z.object({
  otp: z.string().trim().regex(/^\d{6}$/, 'Kode OTP harus 6 digit angka'),
});

export const settingsProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nama wajib diisi')
    .max(LIMITS.nameMax, `Nama maksimal ${LIMITS.nameMax} karakter`),
  bio: z.string().trim().max(LIMITS.bioMax, `Bio maksimal ${LIMITS.bioMax} karakter`),
  avatarUrl: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || v.startsWith('blob:') || isValidHttpUrl(v),
      'URL avatar harus berupa tautan http/https yang valid'
    ),
});
