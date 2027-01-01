import type { NextFunction, Request, Response } from 'express';
import { Types, type HydratedDocument } from 'mongoose';
import { parsePagination } from '../lib/pagination.js';
import { derivePostType } from '../lib/postType.js';
import { derivePostProdiTags, prodiFromNpm, type ProdiTag } from '../lib/prodi.js';
import { escapeRegex } from '../lib/regex.js';
import { AppError } from '../middleware/errorHandler.js';
import { Post, type IPost } from '../models/Post.js';
import { Comment } from '../models/Comment.js';
import { Notification } from '../models/Notification.js';
import { Report } from '../models/Report.js';
import { User, type IUser } from '../models/User.js';
import { generateAiDraft } from '../services/gemini.js';
import { extractGitHubOwnerRepo, fetchGitHubRepoInfo } from '../services/github.js';
import { createCollabNotifications } from '../services/notification.js';
import { deleteCloudinaryAsset, uploadBufferToCloudinary, type UploadedMediaResult } from '../services/upload.js';
import type { AiDraftBody, ListPostsQuery, PostBody, SearchPostsQuery } from '../validators/post.js';

interface PopulatedPerson {
  _id: Types.ObjectId;
  name: string;
  avatarUrl?: string;
  prodi?: ProdiTag;
}

function formatPerson(person: PopulatedPerson | null | undefined) {
  if (!person) {
    return {
      _id: null,
      name: 'Pengguna',
      avatarUrl: '',
      prodi: undefined,
    };
  }
  return {
    _id: person._id,
    name: person.name,
    avatarUrl: person.avatarUrl || '',
    ...(person.prodi ? { prodi: person.prodi } : {}),
  };
}

export function formatPostResponse(
  post: HydratedDocument<IPost>,
  viewer?: HydratedDocument<IUser> | null
) {
  const authorDoc = post.author as unknown as PopulatedPerson;
  const collabDocs = (post.collaborators as unknown as PopulatedPerson[]) || [];
  const likes = post.likes || [];

  const viewerId = viewer ? String(viewer._id) : null;
  const likedByMe = viewerId ? likes.some((id) => String(id) === viewerId) : false;
  const savedByMe = viewer
    ? (viewer.savedPosts || []).some((id) => String(id) === String(post._id))
    : false;

  return {
    _id: post._id,
    author: formatPerson(authorDoc),
    type: post.type,
    title: post.title,
    description: post.description,
    tags: post.tags,
    manualProdiTags: post.manualProdiTags,
    media: post.media,
    links: post.links,
    collaborators: collabDocs.map(formatPerson),
    likeCount: likes.length,
    commentCount: post.commentCount,
    shareCount: post.shareCount,
    likedByMe,
    savedByMe,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

async function resolveValidCollaborators(
  collaboratorIds: string[],
  authorId: string
): Promise<{ ids: Types.ObjectId[]; prodis: Array<ProdiTag | undefined> }> {
  const uniqueIds = Array.from(new Set(collaboratorIds)).filter((id) => id !== authorId);
  if (uniqueIds.length === 0) {
    return { ids: [], prodis: [] };
  }

  const users = await User.find({
    _id: { $in: uniqueIds },
    role: 'internal',
    isVerified: true,
  }).select('_id npm prodi');

  if (users.length !== uniqueIds.length) {
    throw new AppError(400, 'Kolaborator harus merupakan mahasiswa internal yang terdaftar');
  }

  return {
    ids: users.map((u) => u._id),
    prodis: users.map((u) => u.prodi ?? prodiFromNpm(u.npm ?? undefined)),
  };
}

export async function listPosts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const query = (req.validated?.query ?? req.query) as ListPostsQuery;
    const { page, limit, skip } = parsePagination(query);

    const filter: Record<string, unknown> = {};
    if (query.tags) {
      const tagList = query.tags
        .split(',')
        .map((t) => t.trim().replace(/^#+/, '').toLowerCase())
        .filter(Boolean);
      if (tagList.length > 0) {
        filter.tags = { $in: tagList };
      }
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

export async function searchPosts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const query = (req.validated?.query ?? req.query) as SearchPostsQuery;
    const { page, limit, skip } = parsePagination(query);

    const conditions: Record<string, unknown>[] = [];

    if (query.type) {
      conditions.push({ type: query.type });
    }

    if (query.tags) {
      const tagList = query.tags
        .split(',')
        .map((t) => t.trim().replace(/^#+/, '').toLowerCase())
        .filter(Boolean);
      if (tagList.length > 0) {
        conditions.push({ tags: { $in: tagList } });
      }
    }

    const cleanedQ = (query.q ?? '').trim().replace(/^#+/, '');
    if (cleanedQ) {
      const pattern = new RegExp(escapeRegex(cleanedQ), 'i');
      conditions.push({
        $or: [{ title: pattern }, { tags: pattern }],
      });
    }

    const filter = conditions.length > 0 ? { $and: conditions } : {};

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

export async function getPostById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const post = await Post.findById(id)
      .populate('author', '_id name avatarUrl prodi')
      .populate('collaborators', '_id name avatarUrl prodi');

    if (!post) {
      throw new AppError(404, 'Postingan tidak ditemukan');
    }

    res.json({
      success: true,
      data: formatPostResponse(post, req.user),
    });
  } catch (err) {
    next(err);
  }
}

export async function createPost(req: Request, res: Response, next: NextFunction): Promise<void> {
  let uploadedMedia: UploadedMediaResult[] = [];
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const body = req.body as PostBody;
    const files = Array.isArray(req.files) ? req.files : [];

    if (files.length === 0 && body.links.length === 0) {
      throw new AppError(
        400,
        'Postingan membutuhkan minimal satu lampiran atau link'
      );
    }

    const { ids: collabIds, prodis: collabProdis } = await resolveValidCollaborators(
      body.collaborators,
      String(req.user._id)
    );

    if (files.length > 0) {
      uploadedMedia = await Promise.all(
        files.map((file) => uploadBufferToCloudinary(file, 'mdp-expo/posts'))
      );
    }

    const authorProdi = req.user.prodi ?? prodiFromNpm(req.user.npm ?? undefined);
    const prodiTags = derivePostProdiTags({
      authorProdi,
      collaboratorProdis: collabProdis,
      manualProdiTags: body.manualProdiTags,
    });
    const mergedTags = Array.from(
      new Set([
        ...prodiTags.map((p) => p.toLowerCase()),
        ...body.freeTags.slice(0, 5),
      ])
    );

    const derivedType = derivePostType({
      media: uploadedMedia,
      links: body.links,
    });

    const created = await Post.create({
      author: req.user._id,
      type: derivedType,
      title: body.title,
      description: body.description,
      tags: mergedTags,
      manualProdiTags: body.manualProdiTags,
      media: uploadedMedia,
      links: body.links,
      collaborators: collabIds,
    });

    const populated = await Post.findById(created._id)
      .populate('author', '_id name avatarUrl prodi')
      .populate('collaborators', '_id name avatarUrl prodi');

    if (!populated) {
      throw new AppError(500, 'Gagal memuat postingan');
    }

    if (collabIds.length > 0) {
      await createCollabNotifications(collabIds, req.user._id, created._id);
    }

    res.status(201).json({
      success: true,
      data: formatPostResponse(populated, req.user),
    });
  } catch (err) {
    if (uploadedMedia.length > 0) {
      await Promise.all(
        uploadedMedia.map((m) => deleteCloudinaryAsset(m.publicId, m.resourceType))
      );
    }
    next(err);
  }
}

export async function updatePost(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const { id } = req.params;
    const body = req.body as PostBody;

    const post = await Post.findById(id);
    if (!post) {
      throw new AppError(404, 'Postingan tidak ditemukan');
    }
    if (String(post.author) !== String(req.user._id)) {
      throw new AppError(403, 'Anda tidak memiliki izin untuk mengedit postingan ini');
    }

    if (post.media.length === 0 && body.links.length === 0) {
      throw new AppError(
        400,
        'Postingan membutuhkan minimal satu lampiran atau link'
      );
    }

    const { ids: collabIds, prodis: collabProdis } = await resolveValidCollaborators(
      body.collaborators,
      String(req.user._id)
    );

    const authorProdi = req.user.prodi ?? prodiFromNpm(req.user.npm ?? undefined);
    const prodiTags = derivePostProdiTags({
      authorProdi,
      collaboratorProdis: collabProdis,
      manualProdiTags: body.manualProdiTags,
    });
    const mergedTags = Array.from(
      new Set([
        ...prodiTags.map((p) => p.toLowerCase()),
        ...body.freeTags.slice(0, 5),
      ])
    );

    const previousCollabSet = new Set(post.collaborators.map((cid) => String(cid)));
    const newlyAddedCollabs = collabIds.filter((cid) => !previousCollabSet.has(String(cid)));

    post.type = derivePostType({
      media: post.media,
      links: body.links,
    });
    post.title = body.title;
    post.description = body.description;
    post.tags = mergedTags;
    post.manualProdiTags = body.manualProdiTags;
    post.links = body.links;
    post.collaborators = collabIds;

    await post.save();

    if (newlyAddedCollabs.length > 0) {
      await createCollabNotifications(newlyAddedCollabs, req.user._id, post._id);
    }

    const populated = await Post.findById(post._id)
      .populate('author', '_id name avatarUrl prodi')
      .populate('collaborators', '_id name avatarUrl prodi');

    if (!populated) {
      throw new AppError(500, 'Gagal memuat postingan');
    }

    res.json({
      success: true,
      data: formatPostResponse(populated, req.user),
    });
  } catch (err) {
    next(err);
  }
}

export async function deletePost(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const { id } = req.params;
    const post = await Post.findById(id);
    if (!post) {
      throw new AppError(404, 'Postingan tidak ditemukan');
    }
    if (String(post.author) !== String(req.user._id)) {
      throw new AppError(403, 'Anda tidak memiliki izin untuk menghapus postingan ini');
    }

    if (post.media.length > 0) {
      await Promise.all(
        post.media.map((m) => deleteCloudinaryAsset(m.publicId, m.resourceType))
      );
    }

    await Promise.all([
      Comment.deleteMany({ post: post._id }),
      Notification.deleteMany({ post: post._id }),
      Report.deleteMany({ post: post._id }),
      User.updateMany({ savedPosts: post._id }, { $pull: { savedPosts: post._id } }),
      User.updateMany({ pinnedPost: post._id }, { $set: { pinnedPost: null } }),
      Post.deleteOne({ _id: post._id }),
    ]);

    res.json({
      success: true,
      message: 'Postingan berhasil dihapus',
    });
  } catch (err) {
    next(err);
  }
}

export async function pinPost(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const { id } = req.params;
    const post = await Post.findById(id);
    if (!post) {
      throw new AppError(404, 'Postingan tidak ditemukan');
    }
    if (String(post.author) !== String(req.user._id)) {
      throw new AppError(403, 'Hanya pemilik yang dapat menyematkan postingan');
    }

    await User.updateOne({ _id: req.user._id }, { $set: { pinnedPost: post._id } });

    res.json({
      success: true,
      data: { pinnedPost: post._id },
    });
  } catch (err) {
    next(err);
  }
}

export async function unpinPost(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Autentikasi diperlukan');
    }

    const { id } = req.params;
    const post = await Post.findById(id);
    if (!post) {
      throw new AppError(404, 'Postingan tidak ditemukan');
    }
    if (String(post.author) !== String(req.user._id)) {
      throw new AppError(403, 'Hanya pemilik yang dapat melepas sematan postingan');
    }

    await User.updateOne(
      { _id: req.user._id, pinnedPost: post._id },
      { $set: { pinnedPost: null } }
    );

    res.json({
      success: true,
      data: { pinnedPost: null },
    });
  } catch (err) {
    next(err);
  }
}

export async function getPostRepoInfo(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const post = await Post.findById(id).select('links');
    if (!post) {
      throw new AppError(404, 'Postingan tidak ditemukan');
    }

    const firstGitHubUrl = post.links.find((url) => extractGitHubOwnerRepo(url) !== null);
    if (!firstGitHubUrl) {
      throw new AppError(404, 'Info repo tidak tersedia');
    }

    const repoInfo = await fetchGitHubRepoInfo(firstGitHubUrl);
    res.json({
      success: true,
      data: repoInfo,
    });
  } catch (err) {
    next(err);
  }
}

export async function createAiDraft(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = req.body as AiDraftBody;
    const draft = await generateAiDraft({
      context: body.context,
      title: body.title,
      description: body.description,
    });

    res.json({
      success: true,
      data: draft,
    });
  } catch (err) {
    next(err);
  }
}

