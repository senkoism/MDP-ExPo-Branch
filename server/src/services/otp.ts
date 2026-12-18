import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { env } from '../config/env.js';
import { getTransporter, isSmtpConfigured } from '../config/mailer.js';
import { AppError } from '../middleware/errorHandler.js';

const OTP_EXPIRES_MS = 10 * 60 * 1000;
export const OTP_COOLDOWN_MS = 60 * 1000;
const EMAIL_TIMEOUT_MS = 10000;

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

function parseSender(raw: string): { name: string; email: string } {
  const trimmed = raw.trim();
  const match = /^(?:"?([^"<]+)"?\s*)?<([^>]+)>$/.exec(trimmed);
  if (match && match[2]) {
    return {
      name: (match[1] || 'MDP ExPo').trim(),
      email: match[2].trim(),
    };
  }
  return {
    name: 'MDP ExPo',
    email: trimmed,
  };
}

async function sendViaGas({ to, code }: { to: string; code: string }): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EMAIL_TIMEOUT_MS);

  try {
    const res = await fetch(env.gasMailUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        secret: env.gasMailSecret,
        to,
        subject: 'Kode Verifikasi OTP MDP ExPo',
        text: `Kode OTP Anda adalah ${code}. Kode ini berlaku selama 10 menit.`,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new AppError(503, 'Layanan email sedang tidak tersedia');
    }

    const rawText = await res.text();
    try {
      const parsed = JSON.parse(rawText) as { ok?: boolean };
      if (parsed && parsed.ok === false) {
        throw new AppError(503, 'Layanan email sedang tidak tersedia');
      }
    } catch (err) {
      if (err instanceof AppError) throw err;
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(503, 'Layanan email sedang tidak tersedia');
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaBrevo({ to, code }: { to: string; code: string }): Promise<void> {
  const sender = parseSender(env.mailFrom || env.smtpUser);
  if (!sender.email) {
    throw new AppError(503, 'Layanan email tidak tersedia');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EMAIL_TIMEOUT_MS);

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': env.brevoApiKey,
      },
      body: JSON.stringify({
        sender,
        to: [{ email: to }],
        subject: 'Kode Verifikasi OTP MDP ExPo',
        textContent: `Kode OTP Anda adalah ${code}. Kode ini berlaku selama 10 menit.`,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new AppError(503, 'Layanan email sedang tidak tersedia');
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(503, 'Layanan email sedang tidak tersedia');
  } finally {
    clearTimeout(timer);
  }
}

export async function sendOtpEmail({ to, code }: { to: string; code: string }): Promise<void> {
  if (env.gasMailUrl) {
    await sendViaGas({ to, code });
    return;
  }

  if (env.brevoApiKey) {
    await sendViaBrevo({ to, code });
    return;
  }

  const transporter = getTransporter();
  if (!transporter || !isSmtpConfigured()) {
    if (env.nodeEnv !== 'production') {
      console.log(`[DEV OTP] ${to}: ${code}`);
      return;
    }
    throw new AppError(503, 'Layanan email tidak tersedia');
  }

  try {
    await transporter.sendMail({
      from: env.mailFrom || env.smtpUser,
      to,
      subject: 'Kode Verifikasi OTP MDP ExPo',
      text: `Kode OTP Anda adalah ${code}. Kode ini berlaku selama 10 menit.`,
    });
  } catch {
    throw new AppError(503, 'Layanan email sedang tidak tersedia');
  }
}
