import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { verifyCsrf } from '../../middleware/csrf';
import { authRateLimiter } from '../../middleware/rate-limit';
import { validateBody } from '../../middleware/validate';
import {
  getCurrentUserHandler,
  loginHandler,
  logoutHandler,
  registerHandler,
  resendVerificationHandler,
  updateCurrentUserHandler,
  verifyEmailHandler,
} from './auth.controller';
import {
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  updateProfileSchema,
  verifyEmailSchema,
} from './auth.validation';

const authRouter = Router();

authRouter.post('/register', authRateLimiter, validateBody(registerSchema), registerHandler);
authRouter.post('/login', authRateLimiter, validateBody(loginSchema), loginHandler);
authRouter.post('/verify-email', authRateLimiter, validateBody(verifyEmailSchema), verifyEmailHandler);
authRouter.post(
  '/resend-verification',
  authRateLimiter,
  validateBody(resendVerificationSchema),
  resendVerificationHandler
);
authRouter.post('/logout', authenticate, verifyCsrf, logoutHandler);
authRouter.get('/me', authenticate, getCurrentUserHandler);
authRouter.patch(
  '/me',
  authenticate,
  verifyCsrf,
  validateBody(updateProfileSchema),
  updateCurrentUserHandler
);

export default authRouter;
