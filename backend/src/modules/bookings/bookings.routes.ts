import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { verifyCsrf } from '../../middleware/csrf';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import { eventIdParamSchema } from '../events/events.validation';
import { requirePermission } from '../rbac/rbac.middleware';
import {
  bookTicketsHandler,
  cancelBookingHandler,
  getMyBookingsHandler,
} from './bookings.controller';
import {
  bookingIdParamSchema,
  bookTicketsSchema,
  myBookingsQuerySchema,
} from './bookings.validation';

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

bookingsRouter.get(
  '/bookings/me',
  authenticate,
  requirePermission('bookings:read_own'),
  validateQuery(myBookingsQuerySchema),
  getMyBookingsHandler
);

bookingsRouter.post(
  '/bookings/:id/cancel',
  authenticate,
  verifyCsrf,
  requirePermission('bookings:cancel_own'),
  validateParams(bookingIdParamSchema),
  cancelBookingHandler
);

export default bookingsRouter;
