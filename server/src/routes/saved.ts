import { Router } from 'express';
import { listSavedPosts } from '../controllers/interactionController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { paginationQuerySchema } from '../validators/interaction.js';

const router = Router();

router.get('/', requireAuth, validate({ query: paginationQuerySchema }), listSavedPosts);

export default router;

