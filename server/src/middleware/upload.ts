import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { AppError } from './errorHandler.js';

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const VIDEO_MIMES = new Set(['video/mp4', 'video/webm']);
const PDF_MIME = 'application/pdf';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB
const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

const storage = multer.memoryStorage();

const postUpload = multer({
  storage,
  limits: {
    files: 4,
    fileSize: MAX_VIDEO_BYTES,
  },
}).array('media', 4);

function validatePostFiles(files: Express.Multer.File[]): void {
  if (files.length === 0) return;

  let kind: 'image' | 'video' | 'raw' | null = null;

  for (const file of files) {
    let currentKind: 'image' | 'video' | 'raw';
    if (IMAGE_MIMES.has(file.mimetype)) {
      currentKind = 'image';
      if (file.size > MAX_IMAGE_BYTES) {
        throw new AppError(400, 'Ukuran setiap gambar maksimal 5 MB');
      }
    } else if (VIDEO_MIMES.has(file.mimetype)) {
      currentKind = 'video';
      if (file.size > MAX_VIDEO_BYTES) {
        throw new AppError(400, 'Ukuran video maksimal 50 MB');
      }
    } else if (file.mimetype === PDF_MIME) {
      currentKind = 'raw';
      if (file.size > MAX_PDF_BYTES) {
        throw new AppError(400, 'Ukuran file PDF maksimal 10 MB');
      }
    } else {
      throw new AppError(400, 'Format file tidak didukung (hanya JPG, PNG, WebP, MP4, WebM, atau PDF)');
    }

    if (kind === null) {
      kind = currentKind;
    } else if (kind !== currentKind) {
      throw new AppError(400, 'Satu jenis lampiran per postingan');
    }
  }

  if (kind === 'image' && files.length > 4) {
    throw new AppError(400, 'Maksimal 4 gambar per postingan');
  }
  if ((kind === 'video' || kind === 'raw') && files.length > 1) {
    throw new AppError(400, 'Maksimal 1 video atau 1 PDF per postingan');
  }
}

export function uploadPostMedia(req: Request, res: Response, next: NextFunction): void {
  postUpload(req, res, (err: unknown) => {
    if (err) {
      next(err);
      return;
    }
    try {
      const files = Array.isArray(req.files) ? req.files : [];
      validatePostFiles(files);
      next();
    } catch (validationErr) {
      next(validationErr);
    }
  });
}

const avatarUpload = multer({
  storage,
  limits: {
    files: 1,
    fileSize: MAX_IMAGE_BYTES,
  },
}).single('avatar');

export function uploadAvatar(req: Request, res: Response, next: NextFunction): void {
  avatarUpload(req, res, (err: unknown) => {
    if (err) {
      next(err);
      return;
    }
    if (req.file && !IMAGE_MIMES.has(req.file.mimetype)) {
      next(new AppError(400, 'Format avatar harus JPG, PNG, atau WebP (maksimal 5 MB)'));
      return;
    }
    next();
  });
}

