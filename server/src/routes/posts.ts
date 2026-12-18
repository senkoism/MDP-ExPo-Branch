import { Router } from 'express';
import {
  createPost,
  deletePost,
  getPostById,
  listPosts,
  searchPosts,
  updatePost,
} from '../controllers/postController.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { uploadPostMedia } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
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

export default router;

