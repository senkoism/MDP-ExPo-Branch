import bcrypt from 'bcrypt';
import type { NextFunction, Request, Response } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { HydratedDocument } from 'mongoose';
import { env } from '../config/env.js';
import { prodiFromNpm, type ProdiTag } from '../lib/prodi.js';
import { AppError } from '../middleware/errorHandler.js';
import { Student } from '../models/Student.js';
import { User, type IUser } from '../models/User.js';
import { createOtpPayload, OTP_COOLDOWN_MS, sendOtpEmail } from '../services/otp.js';
import { lookupStudentByNpm } from '../services/studentLookup.js';
import type {
  LoginBody,
  RegisterBody,
  ResendOtpBody,
  VerifyOtpBody,
} from '../validators/auth.js';

const EMAIL_LOCAL_NPM_RE = /^[a-z0-9._-]+_(\d{10})$/i;

function isInternalDomain(email: string): boolean {
  const domain = email.split('@')[1]?.toLowerCase() || '';
  return env.internalEmailDomains.includes(domain);
}

function sanitizeUser(user: HydratedDocument<IUser>) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    ...(user.npm ? { npm: user.npm } : {}),
    ...(user.prodi ? { prodi: user.prodi } : {}),
    avatarUrl: user.avatarUrl || '',
    bio: user.bio || '',
    isVerified: user.isVerified,
    savedPosts: user.savedPosts || [],
    pinnedPost: user.pinnedPost ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function signToken(user: HydratedDocument<IUser>): string {
  if (!env.jwtSecret) {
    throw new AppError(500, 'JWT_SECRET is not configured');
  }
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    env.jwtSecret,
    options
  );
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, email, password, npm } = req.body as RegisterBody;
    const internal = isInternalDomain(email);
    const role: 'internal' | 'external' = internal ? 'internal' : 'external';

    let verifiedNpm: string | undefined;
    let derivedProdi: ProdiTag | undefined;

    if (internal) {
      const localPart = email.split('@')[0] || '';
      const localMatch = EMAIL_LOCAL_NPM_RE.exec(localPart);
      if (!npm || !/^\d{10}$/.test(npm) || !localMatch || localMatch[1] !== npm) {
        throw new AppError(400, 'NPM tidak sesuai dengan email');
      }

      // Check if NPM is already used by another user before calling external lookup
      const existingByNpm = await User.findOne({ npm });
      if (existingByNpm && (existingByNpm.email !== email || existingByNpm.isVerified)) {
        throw new AppError(409, 'NPM sudah terdaftar');
      }

      // Local-first Student roster check
      let student = await Student.findOne({ npm });
      if (!student) {
        if (env.npmLookupUrl) {
          const lookedUp = await lookupStudentByNpm(npm);
          if (!lookedUp) {
            throw new AppError(400, 'NPM tidak terdaftar di data mahasiswa MDP');
          }
          student = await Student.findOneAndUpdate(
            { npm: lookedUp.npm },
            { $set: { name: lookedUp.name, npm: lookedUp.npm } },
            { upsert: true, new: true }
          );
        } else {
          throw new AppError(400, 'NPM tidak terdaftar di data mahasiswa MDP');
        }
      }

      verifiedNpm = npm;
      derivedProdi = prodiFromNpm(npm);
    }

    const existingByEmail = await User.findOne({ email });
    if (existingByEmail) {
      if (existingByEmail.isVerified) {
        throw new AppError(409, 'Email sudah terdaftar');
      }

      const lastSentAt = existingByEmail.otp?.lastSentAt?.getTime() || 0;
      if (Date.now() - lastSentAt < OTP_COOLDOWN_MS) {
        throw new AppError(429, 'Tunggu 60 detik sebelum meminta kode OTP lagi');
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const { code, otp } = await createOtpPayload();

      existingByEmail.name = name;
      existingByEmail.passwordHash = passwordHash;
      existingByEmail.role = role;
      existingByEmail.npm = verifiedNpm;
      existingByEmail.prodi = derivedProdi;
      existingByEmail.otp = otp;
      await existingByEmail.save();

      await sendOtpEmail({ to: email, code });

      res.status(200).json({
        success: true,
        data: { email },
        message: 'Kode OTP telah dikirim ke email Anda',
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { code, otp } = await createOtpPayload();

    await User.create({
      name,
      email,
      passwordHash,
      role,
      ...(verifiedNpm ? { npm: verifiedNpm } : {}),
      ...(derivedProdi ? { prodi: derivedProdi } : {}),
      isVerified: false,
      otp,
    });

    await sendOtpEmail({ to: email, code });

    res.status(201).json({
      success: true,
      data: { email },
      message: 'Registrasi berhasil, silakan verifikasi OTP',
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, otp } = req.body as VerifyOtpBody;
    const user = await User.findOne({ email });
    if (!user) {
      throw new AppError(404, 'Akun tidak ditemukan');
    }
    if (user.isVerified) {
      throw new AppError(400, 'Akun sudah terverifikasi');
    }
    if (!user.otp?.codeHash || !user.otp?.expiresAt) {
      throw new AppError(400, 'Kode OTP tidak tersedia');
    }
    if (user.otp.expiresAt.getTime() < Date.now()) {
      throw new AppError(400, 'Kode OTP telah kedaluwarsa');
    }

    const matches = await bcrypt.compare(otp, user.otp.codeHash);
    if (!matches) {
      throw new AppError(400, 'Kode OTP tidak valid');
    }

    user.isVerified = true;
    user.otp = undefined;
    await user.save();

    const token = signToken(user);
    res.json({
      success: true,
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function resendOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email } = req.body as ResendOtpBody;
    const user = await User.findOne({ email });
    if (!user) {
      throw new AppError(404, 'Akun tidak ditemukan');
    }
    if (user.isVerified) {
      throw new AppError(400, 'Akun sudah terverifikasi');
    }

    const lastSentAt = user.otp?.lastSentAt?.getTime() || 0;
    if (Date.now() - lastSentAt < OTP_COOLDOWN_MS) {
      throw new AppError(429, 'Tunggu 60 detik sebelum mengirim ulang OTP');
    }

    const { code, otp } = await createOtpPayload();
    user.otp = otp;
    await user.save();

    await sendOtpEmail({ to: email, code });

    res.json({
      success: true,
      message: 'Kode OTP dikirim ulang',
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body as LoginBody;
    const user = await User.findOne({ email });
    if (!user) {
      throw new AppError(401, 'Email atau kata sandi salah');
    }

    const passwordOk = await bcrypt.compare(password, user.passwordHash);
    if (!passwordOk) {
      throw new AppError(401, 'Email atau kata sandi salah');
    }

    if (!user.isVerified) {
      throw new AppError(403, 'Akun belum terverifikasi. Silakan verifikasi OTP terlebih dahulu');
    }

    const token = signToken(user);
    res.json({
      success: true,
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function me(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Autentikasi diperlukan' });
    return;
  }
  res.json({
    success: true,
    data: {
      user: sanitizeUser(req.user),
    },
  });
}

