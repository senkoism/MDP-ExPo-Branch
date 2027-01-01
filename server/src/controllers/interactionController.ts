import type { NextFunction, Request, Response } from 'express';
import type { HydratedDocument, Types } from 'mongoose';
import { parsePagination } from '../lib/pagination.js';
import type { ProdiTag } from '../lib/prodi.js';
import { AppError } from '../middleware/errorHandler.js';
import { Comment, type IComment } from '../models/Comment.js';
import { Post } from '../models/Post.js';
import { Report } from '../models/Report.js';
import { User } from '../models/User.js';
import { createCommentNotification, createLikeNotification } from '../services/notification.js';
import type { CreateCommentBody, PaginationQueryInput, ReportBody } from '../validators/interaction.js';
import { formatPostResponse } from './postController.js';

interface PopulatedPerson {
  _id: Types.ObjectId;
  name: string;
  avatarUrl?: string;
  prodi?: ProdiTag;
}

function formatCommentResponse(comment: HydratedDocument<IComment>) {
  const authorDoc = comment.author as unknown as PopulatedPerson | null | undefined;
  return {
    _id: comment._id,
    post: comment.post,
    author: authorDoc
      ? {
        _id: authorDoc._id,
        name: authorDoc.name,
        avatarUrl: authorDoc.avatarUrl || '',
        ...(authorDoc.prodi ? { prodi: authorDoc.prodi } : {}),
      }
      : {
        _id: null,
        name: 'Pengguna',
        avatarUrl: '',
      },
    text: comment.text,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
  };
}

export async function toggleLike(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const { id } = req.params;
    const post = await Post.findById(id);
    if (!post) {
      throw new AppError(404, 'Postingan tidak ditemukan');
    }

    const userIdStr = String(req.user._id);
    const alreadyLiked = post.likes.some((uid) => String(uid) === userIdStr);

    const updated = await Post.findByIdAndUpdate(
      id,
      alreadyLiked
        ? { $pull: { likes: req.user._id } }
        : { $addToSet: { likes: req.user._id } },
      { new: true }
    );

    if (!updated) {
      throw new AppError(404, 'Postingan tidak ditemukan');
    }

    if (!alreadyLiked) {
      await createLikeNotification(post.author, req.user._id, post._id);
    }

    res.json({
      success: true,
      data: {
        likedByMe: !alreadyLiked,
        likeCount: updated.likes.length,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listComments(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const postExists = await Post.exists({ _id: id });
    if (!postExists) {
      throw new AppError(404, 'Postingan tidak ditemukan');
    }

    const query = (req.validated?.query ?? req.query) as PaginationQueryInput;
    const { page, limit, skip } = parsePagination(query);

    const [items, total] = await Promise.all([
      Comment.find({ post: id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('author', '_id name avatarUrl prodi'),
      Comment.countDocuments({ post: id }),
    ]);

    res.json({
      success: true,
      data: {
        items: items.map(formatCommentResponse),
        page,
        limit,
        total,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createComment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const { id } = req.params;
    const { text } = req.body as CreateCommentBody;

    const post = await Post.findById(id);
    if (!post) {
      throw new AppError(404, 'Postingan tidak ditemukan');
    }

    const created = await Comment.create({
      post: post._id,
      author: req.user._id,
      text,
    });

    await Post.updateOne({ _id: post._id }, { $inc: { commentCount: 1 } });
    await createCommentNotification(post.author, req.user._id, post._id);

    const populated = await Comment.findById(created._id).populate(
      'author',
      '_id name avatarUrl prodi'
    );

    if (!populated) {
      throw new AppError(500, 'Gagal memuat komentar');
    }

    res.status(201).json({
      success: true,
      data: formatCommentResponse(populated),
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteComment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const { id } = req.params;
    const comment = await Comment.findById(id);
    if (!comment) {
      throw new AppError(404, 'Komentar tidak ditemukan');
    }

    if (String(comment.author) !== String(req.user._id)) {
      throw new AppError(403, 'Anda tidak memiliki izin untuk menghapus komentar ini');
    }

    await Comment.deleteOne({ _id: comment._id });
    await Post.updateOne(
      { _id: comment.post, commentCount: { $gt: 0 } },
      { $inc: { commentCount: -1 } }
    );

    res.json({
      success: true,
      message: 'Komentar berhasil dihapus',
    });
  } catch (err) {
    next(err);
  }
}

export async function sharePost(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const { id } = req.params;
    const updated = await Post.findByIdAndUpdate(
      id,
      { $inc: { shareCount: 1 } },
      { new: true }
    );

    if (!updated) {
      throw new AppError(404, 'Postingan tidak ditemukan');
    }

    res.json({
      success: true,
      data: {
        shareCount: updated.shareCount,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function toggleSave(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const { id } = req.params;
    const post = await Post.findById(id);
    if (!post) {
      throw new AppError(404, 'Postingan tidak ditemukan');
    }

    const postIdStr = String(post._id);
    const alreadySaved = (req.user.savedPosts || []).some((pid) => String(pid) === postIdStr);

    await User.updateOne(
      { _id: req.user._id },
      alreadySaved
        ? { $pull: { savedPosts: post._id } }
        : { $addToSet: { savedPosts: post._id } }
    );

    res.json({
      success: true,
      data: {
        savedByMe: !alreadySaved,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listSavedPosts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const query = (req.validated?.query ?? req.query) as PaginationQueryInput;
    const { page, limit, skip } = parsePagination(query);

    const savedIds = req.user.savedPosts || [];
    if (savedIds.length === 0) {
      res.json({
        success: true,
        data: { items: [], page, limit, total: 0 },
      });
      return;
    }

    const filter = { _id: { $in: savedIds } };
    const [items, total] = await Promise.all([
      Post.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('author', '_id name avatarUrl prodi')
        .populate('collaborators', '_id name avatarUrl prodi'),
      Post.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        items: items.map((post) => formatPostResponse(post, req.user)),
        page,
        limit,
        total,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function reportPost(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const { id } = req.params;
    const { reason, details } = req.body as ReportBody;

    const post = await Post.findById(id).select('_id author');
    if (!post) {
      throw new AppError(404, 'Postingan tidak ditemukan');
    }

    if (String(post.author) === String(req.user._id)) {
      throw new AppError(403, 'Tidak dapat melaporkan postingan sendiri');
    }

    try {
      const report = await Report.create({
        post: post._id,
        reporter: req.user._id,
        reason,
        details,
      });

      res.status(201).json({
        success: true,
        data: {
          _id: report._id,
          status: report.status,
        },
        message: 'Laporan terkirim',
      });
    } catch (createErr: unknown) {
      if (
        typeof createErr === 'object' &&
        createErr !== null &&
        'code' in createErr &&
        (createErr as { code: unknown }).code === 11000
      ) {
        throw new AppError(409, 'Postingan sudah kamu laporkan');
      }
      throw createErr;
    }
  } catch (err) {
    next(err);
  }
}

