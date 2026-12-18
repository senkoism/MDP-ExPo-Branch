import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';

export interface ErrorDetail {
  path: string;
  message: string;
}

export class AppError extends Error {
  readonly statusCode: number;
  readonly details?: ErrorDetail[];

  constructor(statusCode: number, message: string, details?: ErrorDetail[]) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function notFoundHandler(_req: Request, res: Response): Response {
  return res.status(404).json({
    success: false,
    message: 'Route not found',
  });
}

function hasNumberCode(err: unknown): err is { code: number } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as { code: unknown }).code === 'number'
  );
}

function hasErrorName(err: unknown): err is { name: string; message?: string } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'name' in err &&
    typeof (err as { name: unknown }).name === 'string'
  );
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // Mongoose duplicate key error
  if (hasNumberCode(err) && err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'Resource already exists',
    });
  }

  // Mongoose cast error (invalid ObjectId)
  if (hasErrorName(err) && err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier format',
    });
  }

  // Multer file size / upload errors
  if (hasErrorName(err) && err.name === 'MulterError') {
    return res.status(400).json({
      success: false,
      message: err.message || 'File upload error',
    });
  }

  if (env.nodeEnv !== 'production') {
    console.error(err);
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
}

