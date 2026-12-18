import { z } from 'zod';

export const registerBodySchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi').max(60, 'Nama maksimal 60 karakter'),
  email: z.string().trim().toLowerCase().email('Format email tidak valid'),
  password: z
    .string()
    .min(8, 'Kata sandi minimal 8 karakter')
    .max(100, 'Kata sandi maksimal 100 karakter'),
  npm: z.string().trim().optional(),
});

export type RegisterBody = z.infer<typeof registerBodySchema>;

export const verifyOtpBodySchema = z.object({
  email: z.string().trim().toLowerCase().email('Format email tidak valid'),
  otp: z.string().trim().regex(/^\d{6}$/, 'Kode OTP harus 6 digit'),
});

export type VerifyOtpBody = z.infer<typeof verifyOtpBodySchema>;

export const resendOtpBodySchema = z.object({
  email: z.string().trim().toLowerCase().email('Format email tidak valid'),
});

export type ResendOtpBody = z.infer<typeof resendOtpBodySchema>;

export const loginBodySchema = z.object({
  email: z.string().trim().toLowerCase().email('Format email tidak valid'),
  password: z.string().min(1, 'Kata sandi wajib diisi'),
});

export type LoginBody = z.infer<typeof loginBodySchema>;

