import { Router } from 'express';
import {
  getUserCollaborations,
  getUserPosts,
  getUserProfile,
  searchInternalUsers,
  updateMyProfile,
} from '../controllers/userController.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { uploadAvatar } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { paginationQuerySchema } from '../validators/interaction.js';
import {
  searchUsersQuerySchema,
  updateProfileBodySchema,
  userIdParamSchema,
} from '../validators/user.js';

const router = Router();

router.get(
  '/search',
  requireAuth,
  requireRole('internal'),
  validate({ query: searchUsersQuerySchema }),
  searchInternalUsers
);

router.patch(
  '/me',
  requireAuth,
  uploadAvatar,
  validate({ body: updateProfileBodySchema }),
  updateMyProfile
);

router.get('/:id', validate({ params: userIdParamSchema }), getUserProfile);
router.get(
  '/:id/posts',
  optionalAuth,
  validate({ params: userIdParamSchema, query: paginationQuerySchema }),
  getUserPosts
);
router.get(
  '/:id/collaborations',
  optionalAuth,
  validate({ params: userIdParamSchema, query: paginationQuerySchema }),
  getUserCollaborations
);

export default router;

