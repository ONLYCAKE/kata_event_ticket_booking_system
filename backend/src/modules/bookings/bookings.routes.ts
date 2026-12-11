import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { verifyCsrf } from '../../middleware/csrf';
import { validateBody, validateParams } from '../../middleware/validate';
import { eventIdParamSchema } from '../events/events.validation';
import { requirePermission } from '../rbac/rbac.middleware';
import { bookTicketsHandler } from './bookings.controller';
import { bookTicketsSchema } from './bookings.validation';

const bookingsRouter = Router();

bookingsRouter.post(
  '/events/:id/book',
  authenticate,
  verifyCsrf,
  requirePermission('bookings:create'),
  validateParams(eventIdParamSchema),
  validateBody(bookTicketsSchema),
  bookTicketsHandler
);

export default bookingsRouter;

