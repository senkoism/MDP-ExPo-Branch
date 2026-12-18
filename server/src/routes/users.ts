import { Router } from 'express';
import {
  getUserCollaborations,
  getUserPosts,
  getUserProfile,
  updateMyProfile,
} from '../controllers/userController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { uploadAvatar } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { paginationQuerySchema } from '../validators/interaction.js';
import { updateProfileBodySchema, userIdParamSchema } from '../validators/user.js';

const router = Router();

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

