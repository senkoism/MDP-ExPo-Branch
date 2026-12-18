import type { HydratedDocument } from 'mongoose';
import type { IUser } from '../models/User.js';

export interface ValidatedRequestData {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

declare global {
  namespace Express {
    interface Request {
      user?: HydratedDocument<IUser> | null;
      validated?: ValidatedRequestData;
    }
  }
}

