import { Router } from 'express';
import {
  createPost,
  deletePost,
  getPostById,
  listPosts,
  pinPost,
  searchPosts,
  unpinPost,
  updatePost,
} from '../controllers/postController.js';
import {
  createComment,
  listComments,
  sharePost,
  toggleLike,
  toggleSave,
} from '../controllers/interactionController.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { uploadPostMedia } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  createCommentBodySchema,
  paginationQuerySchema,
} from '../validators/interaction.js';
import {
  listPostsQuerySchema,
  postBodySchema,
  postIdParamSchema,
  searchPostsQuerySchema,
} from '../validators/post.js';

const router = Router();

router.get('/', optionalAuth, validate({ query: listPostsQuerySchema }), listPosts);
router.get('/search', optionalAuth, validate({ query: searchPostsQuerySchema }), searchPosts);
router.get('/:id', optionalAuth, validate({ params: postIdParamSchema }), getPostById);

router.post(
  '/',
  requireAuth,
  requireRole('internal'),
  uploadPostMedia,
  validate({ body: postBodySchema }),
  createPost
);

router.patch(
  '/:id',
  requireAuth,
  requireRole('internal'),
  validate({ params: postIdParamSchema, body: postBodySchema }),
  updatePost
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('internal'),
  validate({ params: postIdParamSchema }),
  deletePost
);

router.post(
  '/:id/pin',
  requireAuth,
  requireRole('internal'),
  validate({ params: postIdParamSchema }),
  pinPost
);
router.delete(
  '/:id/pin',
  requireAuth,
  requireRole('internal'),
  validate({ params: postIdParamSchema }),
  unpinPost
);

router.post('/:id/like', requireAuth, validate({ params: postIdParamSchema }), toggleLike);
router.post('/:id/share', requireAuth, validate({ params: postIdParamSchema }), sharePost);
router.post('/:id/save', requireAuth, validate({ params: postIdParamSchema }), toggleSave);
router.get(
  '/:id/comments',
  validate({ params: postIdParamSchema, query: paginationQuerySchema }),
  listComments
);
router.post(
  '/:id/comments',
  requireAuth,
  validate({ params: postIdParamSchema, body: createCommentBodySchema }),
  createComment
);

export default router;

