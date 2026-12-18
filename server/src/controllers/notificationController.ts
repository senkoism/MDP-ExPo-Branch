import type { NextFunction, Request, Response } from 'express';
import type { HydratedDocument, Types } from 'mongoose';
import { parsePagination } from '../lib/pagination.js';
import type { ProdiTag } from '../lib/prodi.js';
import { AppError } from '../middleware/errorHandler.js';
import { Notification, type INotification } from '../models/Notification.js';
import type { PaginationQueryInput } from '../validators/interaction.js';

interface PopulatedPerson {
  _id: Types.ObjectId;
  name: string;
  avatarUrl?: string;
  prodi?: ProdiTag;
}

interface PopulatedPostRef {
  _id: Types.ObjectId;
  title: string;
}

function formatNotification(doc: HydratedDocument<INotification>) {
  const actor = doc.actor as unknown as PopulatedPerson | null | undefined;
  const post = doc.post as unknown as PopulatedPostRef | null | undefined;
  return {
    _id: doc._id,
    actor: actor
      ? {
          _id: actor._id,
          name: actor.name,
          avatarUrl: actor.avatarUrl || '',
          ...(actor.prodi ? { prodi: actor.prodi } : {}),
        }
      : {
          _id: null,
          name: 'Pengguna',
          avatarUrl: '',
        },
    type: doc.type,
    post: post ? { _id: post._id, title: post.title } : { _id: null, title: '' },
    isRead: doc.isRead,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function listNotifications(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const query = (req.validated?.query ?? req.query) as PaginationQueryInput;
    const { page, limit, skip } = parsePagination(query);

    const filter = { recipient: req.user._id };
    const [items, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('actor', '_id name avatarUrl prodi')
        .populate('post', '_id title'),
      Notification.countDocuments(filter),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);

    res.json({
      success: true,
      data: {
        items: items.map(formatNotification),
        page,
        limit,
        total,
        unreadCount,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const { id } = req.params;
    const notif = await Notification.findOneAndUpdate(
      { _id: id, recipient: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    )
      .populate('actor', '_id name avatarUrl prodi')
      .populate('post', '_id title');

    if (!notif) {
      throw new AppError(404, 'Notifikasi tidak ditemukan');
    }

    res.json({
      success: true,
      data: formatNotification(notif),
    });
  } catch (err) {
    next(err);
  }
}

export async function markAllNotificationsRead(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );

    res.json({
      success: true,
      message: 'Semua notifikasi ditandai sudah dibaca',
    });
  } catch (err) {
    next(err);
  }
}

