import { Router } from 'express';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notificationController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { paginationQuerySchema } from '../validators/interaction.js';
import { notificationIdParamSchema } from '../validators/user.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate({ query: paginationQuerySchema }), listNotifications);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id/read', validate({ params: notificationIdParamSchema }), markNotificationRead);

export default router;

