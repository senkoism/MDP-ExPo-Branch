import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import type { ErrorDetail } from './errorHandler.js';
import type { ValidatedRequestData } from '../types/express.js';

export interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

/**
 * Validates req.body, req.query, and req.params against Zod schemas.
 * Attaches parsed values back onto req.validated (and req.body when provided).
 */
export function validate({ body, query, params }: ValidationSchemas = {}) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const details: ErrorDetail[] = [];
    const validated: ValidatedRequestData = {};

    if (params) {
      const result = params.safeParse(req.params);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            path: ['params', ...issue.path].join('.'),
            message: issue.message,
          });
        }
      } else {
        validated.params = result.data;
      }
    }

    if (query) {
      const result = query.safeParse(req.query);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            path: ['query', ...issue.path].join('.'),
            message: issue.message,
          });
        }
      } else {
        validated.query = result.data;
      }
    }

    if (body) {
      const result = body.safeParse(req.body);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            path: issue.path.join('.') || 'body',
            message: issue.message,
          });
        }
      } else {
        req.body = result.data;
        validated.body = result.data;
      }
    }

    if (details.length > 0) {
      res.status(400).json({
        success: false,
        message: details[0]?.message || 'Validation failed',
        details,
      });
      return;
    }

    req.validated = validated;
    next();
  };
}

