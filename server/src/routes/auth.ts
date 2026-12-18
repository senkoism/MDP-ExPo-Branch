import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { login, me, register, resendOtp, verifyOtp } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  loginBodySchema,
  registerBodySchema,
  resendOtpBodySchema,
  verifyOtpBodySchema,
} from '../validators/auth.js';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Terlalu banyak permintaan autentikasi, coba lagi nanti',
  },
});

const router = Router();

router.use(authLimiter);

router.post('/register', validate({ body: registerBodySchema }), register);
router.post('/verify-otp', validate({ body: verifyOtpBodySchema }), verifyOtp);
router.post('/resend-otp', validate({ body: resendOtpBodySchema }), resendOtp);
router.post('/login', validate({ body: loginBodySchema }), login);
router.get('/me', requireAuth, me);

export default router;

