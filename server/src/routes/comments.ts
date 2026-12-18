import { Router } from 'express';
import { deleteComment } from '../controllers/interactionController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { commentIdParamSchema } from '../validators/interaction.js';

const router = Router();

router.delete('/:id', requireAuth, validate({ params: commentIdParamSchema }), deleteComment);

export default router;

