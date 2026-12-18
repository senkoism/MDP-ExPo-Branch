import type { NextFunction, Request, Response } from 'express';
import { parsePagination } from '../lib/pagination.js';
import { escapeRegex } from '../lib/regex.js';
import { AppError } from '../middleware/errorHandler.js';
import { Post } from '../models/Post.js';
import { User } from '../models/User.js';
import { deleteCloudinaryAsset, uploadBufferToCloudinary } from '../services/upload.js';
import type { PaginationQueryInput } from '../validators/interaction.js';
import type { SearchUsersQuery, UpdateProfileBody } from '../validators/user.js';
import { formatPostResponse } from './postController.js';

export async function searchInternalUsers(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const query = (req.validated?.query ?? req.query) as SearchUsersQuery;
    const q = (query.q ?? '').trim();

    const filter: Record<string, unknown> = {
      role: 'internal',
      isVerified: true,
      _id: { $ne: req.user._id },
    };

    if (q) {
      const pattern = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: pattern }, { npm: pattern }];
    }

    const users = await User.find(filter)
      .sort({ name: 1 })
      .limit(10)
      .select('_id name avatarUrl prodi');

    res.json({
      success: true,
      data: {
        items: users.map((u) => ({
          _id: u._id,
          name: u.name,
          avatarUrl: u.avatarUrl || '',
          ...(u.prodi ? { prodi: u.prodi } : {}),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getUserProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('-passwordHash -otp -avatarPublicId');
    if (!user || !user.isVerified) {
      throw new AppError(404, 'Profil tidak ditemukan');
    }

    const [postCount, collabCount] = await Promise.all([
      Post.countDocuments({ author: user._id }),
      Post.countDocuments({ author: { $ne: user._id }, collaborators: user._id }),
    ]);

    res.json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        role: user.role,
        ...(user.prodi ? { prodi: user.prodi } : {}),
        avatarUrl: user.avatarUrl || '',
        bio: user.bio || '',
        pinnedPost: user.pinnedPost ?? null,
        postCount,
        collabCount,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getUserPosts(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('_id isVerified pinnedPost');
    if (!user || !user.isVerified) {
      throw new AppError(404, 'Profil tidak ditemukan');
    }

    const query = (req.validated?.query ?? req.query) as PaginationQueryInput;
    const { page, limit, skip } = parsePagination(query);

    const filter: Record<string, unknown> = { author: user._id };
    if (user.pinnedPost) {
      filter._id = { $ne: user.pinnedPost };
    }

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

export async function getUserCollaborations(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('_id isVerified');
    if (!user || !user.isVerified) {
      throw new AppError(404, 'Profil tidak ditemukan');
    }

    const query = (req.validated?.query ?? req.query) as PaginationQueryInput;
    const { page, limit, skip } = parsePagination(query);

    const filter = { author: { $ne: user._id }, collaborators: user._id };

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

export async function updateMyProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  let uploadedAvatar: { url: string; publicId: string } | null = null;
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const { name, bio } = req.body as UpdateProfileBody;
    const currentUser = await User.findById(req.user._id);
    if (!currentUser) {
      throw new AppError(404, 'Pengguna tidak ditemukan');
    }

    const oldAvatarPublicId = currentUser.avatarPublicId || '';

    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(req.file, 'mdp-expo/avatars');
      uploadedAvatar = { url: uploaded.url, publicId: uploaded.publicId };
      currentUser.avatarUrl = uploaded.url;
      currentUser.avatarPublicId = uploaded.publicId;
    }

    currentUser.name = name;
    currentUser.bio = bio;
    await currentUser.save();

    if (uploadedAvatar && oldAvatarPublicId && oldAvatarPublicId !== uploadedAvatar.publicId) {
      await deleteCloudinaryAsset(oldAvatarPublicId, 'image');
    }

    res.json({
      success: true,
      data: {
        _id: currentUser._id,
        name: currentUser.name,
        email: currentUser.email,
        role: currentUser.role,
        ...(currentUser.npm ? { npm: currentUser.npm } : {}),
        ...(currentUser.prodi ? { prodi: currentUser.prodi } : {}),
        avatarUrl: currentUser.avatarUrl || '',
        bio: currentUser.bio || '',
        isVerified: currentUser.isVerified,
        savedPosts: currentUser.savedPosts || [],
        pinnedPost: currentUser.pinnedPost ?? null,
        createdAt: currentUser.createdAt,
        updatedAt: currentUser.updatedAt,
      },
    });
  } catch (err) {
    if (uploadedAvatar) {
      await deleteCloudinaryAsset(uploadedAvatar.publicId, 'image');
    }
    next(err);
  }
}

