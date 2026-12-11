import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { verifyCsrf } from '../../middleware/csrf';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import { requirePermission } from '../rbac/rbac.middleware';
import {
  addSeatsHandler,
  createEventHandler,
  deleteEventHandler,
  getEventByIdHandler,
  getUpcomingEventsHandler,
  searchEventsHandler,
  updateEventHandler,
} from './events.controller';
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamSchema,
  searchEventsQuerySchema,
  upcomingEventsQuerySchema,
  updateEventSchema,
} from './events.validation';

const eventsRouter = Router();

// Public event discovery routes (/search must precede /:id)
eventsRouter.get('/', validateQuery(upcomingEventsQuerySchema), getUpcomingEventsHandler);
eventsRouter.get('/search', validateQuery(searchEventsQuerySchema), searchEventsHandler);
eventsRouter.get('/:id', validateParams(eventIdParamSchema), getEventByIdHandler);

// Protected event management routes
eventsRouter.post(
  '/',
  authenticate,
  verifyCsrf,
  requirePermission('events:create'),
  validateBody(createEventSchema),
  createEventHandler
);

eventsRouter.put(
  '/:id',
  authenticate,
  verifyCsrf,
  requirePermission('events:update'),
  validateParams(eventIdParamSchema),
  validateBody(updateEventSchema),
  updateEventHandler
);

eventsRouter.delete(
  '/:id',
  authenticate,
  verifyCsrf,
  requirePermission('events:delete'),
  validateParams(eventIdParamSchema),
  deleteEventHandler
);

eventsRouter.post(
  '/:id/add-seats',
  authenticate,
  verifyCsrf,
  requirePermission('events:add_seats'),
  validateParams(eventIdParamSchema),
  validateBody(addSeatsSchema),
  addSeatsHandler
);

export default eventsRouter;
