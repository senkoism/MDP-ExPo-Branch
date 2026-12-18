import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';
import { User } from '../models/User.js';

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim() || null;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }
    if (!env.jwtSecret) {
      throw new AppError(500, 'JWT_SECRET is not configured');
    }

    let payload: string | jwt.JwtPayload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch {
      throw new AppError(401, 'Token tidak valid atau kedaluwarsa');
    }

    const userId = typeof payload === 'object' && payload !== null ? payload.sub : undefined;
    if (typeof userId !== 'string' || !userId) {
      throw new AppError(401, 'Token tidak valid');
    }

    const user = await User.findById(userId).select('-passwordHash -otp');
    if (!user || !user.isVerified) {
      throw new AppError(401, 'Pengguna tidak ditemukan atau belum terverifikasi');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token || !env.jwtSecret) {
      req.user = null;
      next();
      return;
    }

    const payload = jwt.verify(token, env.jwtSecret);
    const userId = typeof payload === 'object' && payload !== null ? payload.sub : undefined;
    if (typeof userId !== 'string' || !userId) {
      req.user = null;
      next();
      return;
    }

    const user = await User.findById(userId).select('-passwordHash -otp');
    req.user = user && user.isVerified ? user : null;
    next();
  } catch {
    req.user = null;
    next();
  }
}

export function requireRole(...roles: Array<'internal' | 'external'>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Autentikasi diperlukan'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new AppError(403, 'Akses ditolak'));
      return;
    }
    next();
  };
}

