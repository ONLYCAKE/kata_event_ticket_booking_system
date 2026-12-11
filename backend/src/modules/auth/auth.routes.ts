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
} from './auth.controller';
import { loginSchema, registerSchema } from './auth.validation';

const authRouter = Router();

authRouter.post('/register', authRateLimiter, validateBody(registerSchema), registerHandler);
authRouter.post('/login', authRateLimiter, validateBody(loginSchema), loginHandler);
authRouter.post('/logout', authenticate, verifyCsrf, logoutHandler);
authRouter.get('/me', authenticate, getCurrentUserHandler);

export default authRouter;

