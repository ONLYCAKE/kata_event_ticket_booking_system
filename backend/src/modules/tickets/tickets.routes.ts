import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/authenticate';
import { verifyCsrf } from '../../middleware/csrf';
import { authRateLimiter } from '../../middleware/rate-limit';
import { validateBody, validateParams } from '../../middleware/validate';
import { requirePermission } from '../rbac/rbac.middleware';
import {
  checkInTicketHandler,
  getMyTicketByIdHandler,
  getMyTicketsHandler,
  verifyTicketHandler,
} from './tickets.controller';

const ticketIdParamSchema = z.object({
  id: z.string().uuid('Ticket ID must be a valid UUID'),
});

const verifyOrCheckInSchema = z
  .object({
    token: z.string().trim().min(1, 'QR token is required').max(512, 'QR token is invalid'),
    eventId: z.string().uuid('Event ID must be a valid UUID'),
  })
  .strip();

const ticketsRouter = Router();

ticketsRouter.get('/me', authenticate, requirePermission('tickets:read_own'), getMyTicketsHandler);
ticketsRouter.get(
  '/:id',
  authenticate,
  requirePermission('tickets:read_own'),
  validateParams(ticketIdParamSchema),
  getMyTicketByIdHandler
);

ticketsRouter.post(
  '/verify',
  authRateLimiter,
  authenticate,
  verifyCsrf,
  requirePermission('tickets:verify'),
  validateBody(verifyOrCheckInSchema),
  verifyTicketHandler
);

ticketsRouter.post(
  '/check-in',
  authRateLimiter,
  authenticate,
  verifyCsrf,
  requirePermission('tickets:check_in'),
  validateBody(verifyOrCheckInSchema),
  checkInTicketHandler
);

export default ticketsRouter;
