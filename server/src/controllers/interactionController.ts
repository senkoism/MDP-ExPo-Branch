import type { NextFunction, Request, Response } from 'express';
import type { HydratedDocument, Types } from 'mongoose';
import { parsePagination } from '../lib/pagination.js';
import type { ProdiTag } from '../lib/prodi.js';
import { AppError } from '../middleware/errorHandler.js';
import { Comment, type IComment } from '../models/Comment.js';
import { Post } from '../models/Post.js';
import { Report } from '../models/Report.js';
import { User } from '../models/User.js';
import {
  createCommentNotification,
  createLikeNotification,
  createReplyNotification,
} from '../services/notification.js';
import type { CreateCommentBody, PaginationQueryInput, ReportBody } from '../validators/interaction.js';
import { formatPostResponse } from './postController.js';

interface PopulatedPerson {
  _id: Types.ObjectId;
  name: string;
  avatarUrl?: string;
  prodi?: ProdiTag;
}

function formatPersonSummary(person: PopulatedPerson | null | undefined) {
  if (!person) return null;
  return {
    _id: person._id,
    name: person.name,
    avatarUrl: person.avatarUrl || '',
    ...(person.prodi ? { prodi: person.prodi } : {}),
  };
}

interface FormattedComment {
  _id: Types.ObjectId;
  post: Types.ObjectId;
  author: {
    _id: Types.ObjectId | null;
    name: string;
    avatarUrl: string;
    prodi?: ProdiTag;
  };
  parent: Types.ObjectId | null;
  replyTo: {
    _id: Types.ObjectId;
    name: string;
    avatarUrl: string;
    prodi?: ProdiTag;
  } | null;
  text: string;
  createdAt: Date;
  updatedAt: Date;
  replies?: FormattedComment[];
}

function formatCommentResponse(
  comment: HydratedDocument<IComment>,
  replies?: FormattedComment[]
): FormattedComment {
  const authorDoc = comment.author as unknown as PopulatedPerson | null | undefined;
  const replyToDoc = comment.replyTo as unknown as PopulatedPerson | null | undefined;
  return {
    _id: comment._id,
    post: comment.post,
    author: formatPersonSummary(authorDoc) ?? {
      _id: null,
      name: 'Pengguna',
      avatarUrl: '',
    },
    parent: comment.parent ?? null,
    replyTo: formatPersonSummary(replyToDoc),
    text: comment.text,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    ...(replies !== undefined ? { replies } : {}),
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

    const [topLevel, total] = await Promise.all([
      Comment.find({ post: id, parent: null })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('author', '_id name avatarUrl prodi')
        .populate('replyTo', '_id name avatarUrl prodi'),
      Comment.countDocuments({ post: id, parent: null }),
    ]);

    const parentIds = topLevel.map((c) => c._id);
    const repliesList =
      parentIds.length > 0
        ? await Comment.find({ post: id, parent: { $in: parentIds } })
            .sort({ createdAt: 1 })
            .populate('author', '_id name avatarUrl prodi')
            .populate('replyTo', '_id name avatarUrl prodi')
        : [];

    const repliesByParent = new Map<string, FormattedComment[]>();
    for (const rep of repliesList) {
      const pid = String(rep.parent);
      const arr = repliesByParent.get(pid) ?? [];
      arr.push(formatCommentResponse(rep));
      repliesByParent.set(pid, arr);
    }

    res.json({
      success: true,
      data: {
        items: topLevel.map((c) =>
          formatCommentResponse(c, repliesByParent.get(String(c._id)) ?? [])
        ),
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
    const { text, replyToId } = req.body as CreateCommentBody;

    const post = await Post.findById(id);
    if (!post) {
      throw new AppError(404, 'Postingan tidak ditemukan');
    }

    let parent: Types.ObjectId | null = null;
    let replyTo: Types.ObjectId | null = null;

    if (replyToId) {
      const target = await Comment.findOne({ _id: replyToId, post: post._id });
      if (!target) {
        throw new AppError(404, 'Komentar yang dibalas tidak ditemukan');
      }
      parent = target.parent ?? target._id;
      replyTo = target.author;
    }

    const created = await Comment.create({
      post: post._id,
      author: req.user._id,
      parent,
      replyTo,
      text,
    });

    await Post.updateOne({ _id: post._id }, { $inc: { commentCount: 1 } });

    if (replyTo) {
      await createReplyNotification(replyTo, req.user._id, post._id);
      if (String(post.author) !== String(replyTo)) {
        await createCommentNotification(post.author, req.user._id, post._id);
      }
    } else {
      await createCommentNotification(post.author, req.user._id, post._id);
    }

    const populated = await Comment.findById(created._id)
      .populate('author', '_id name avatarUrl prodi')
      .populate('replyTo', '_id name avatarUrl prodi');

    if (!populated) {
      throw new AppError(500, 'Gagal memuat komentar');
    }

    res.status(201).json({
      success: true,
      data: formatCommentResponse(populated, parent ? undefined : []),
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

    const deleteResult = await Comment.deleteMany({
      $or: [{ _id: comment._id }, { parent: comment._id }],
    });
    const deletedCount = deleteResult.deletedCount ?? 1;

    const postDoc = await Post.findById(comment.post);
    if (postDoc) {
      postDoc.commentCount = Math.max(0, postDoc.commentCount - deletedCount);
      await postDoc.save();
    }

    res.json({
      success: true,
      message: 'Komentar berhasil dihapus',
      data: {
        deletedCount,
      },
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

