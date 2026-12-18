import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { env } from '../config/env.js';
import { getTransporter, isSmtpConfigured } from '../config/mailer.js';
import { AppError } from '../middleware/errorHandler.js';

const OTP_EXPIRES_MS = 10 * 60 * 1000;
export const OTP_COOLDOWN_MS = 60 * 1000;

export interface OtpPayload {
  code: string;
  otp: {
    codeHash: string;
    expiresAt: Date;
    lastSentAt: Date;
  };
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export async function createOtpPayload(): Promise<OtpPayload> {
  const code = generateOtpCode();
  const codeHash = await bcrypt.hash(code, 10);
  const now = new Date();
  return {
    code,
    otp: {
      codeHash,
      expiresAt: new Date(now.getTime() + OTP_EXPIRES_MS),
      lastSentAt: now,
    },
  };
}

export async function sendOtpEmail({ to, code }: { to: string; code: string }): Promise<void> {
  const transporter = getTransporter();
  if (!transporter || !isSmtpConfigured()) {
    if (env.nodeEnv !== 'production') {
      console.log(`[DEV OTP] ${to}: ${code}`);
      return;
    }
    throw new AppError(503, 'Layanan email tidak tersedia');
  }

  await transporter.sendMail({
    from: env.mailFrom || env.smtpUser,
    to,
    subject: 'Kode Verifikasi OTP MDP ExPo',
    text: `Kode OTP Anda adalah ${code}. Kode ini berlaku selama 10 menit.`,
  });
}

