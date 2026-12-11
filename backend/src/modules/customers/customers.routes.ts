import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { verifyCsrf } from '../../middleware/csrf';
import { authRateLimiter } from '../../middleware/rate-limit';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import { requirePermission } from '../rbac/rbac.middleware';
import {
  getCustomerAuditLogsHandler,
  getCustomerBookingsHandler,
  getCustomerDetailsHandler,
  getCustomerTicketsHandler,
  listCustomersHandler,
  resendCustomerVerificationHandler,
  updateCustomerStatusHandler,
} from './customers.controller';
import {
  customerHistoryQuerySchema,
  customerIdParamSchema,
  listCustomersQuerySchema,
  updateCustomerStatusSchema,
} from './customers.validation';

const customersRouter = Router();

customersRouter.use(authenticate);

customersRouter.get(
  '/',
  requirePermission('customers:read'),
  validateQuery(listCustomersQuerySchema),
  listCustomersHandler
);

customersRouter.get(
  '/:id',
  requirePermission('customers:view'),
  validateParams(customerIdParamSchema),
  getCustomerDetailsHandler
);

customersRouter.get(
  '/:id/bookings',
  requirePermission('customers:view'),
  validateParams(customerIdParamSchema),
  validateQuery(customerHistoryQuerySchema),
  getCustomerBookingsHandler
);

customersRouter.get(
  '/:id/tickets',
  requirePermission('customers:view'),
  validateParams(customerIdParamSchema),
  validateQuery(customerHistoryQuerySchema),
  getCustomerTicketsHandler
);

customersRouter.get(
  '/:id/audit-logs',
  requirePermission('customers:view'),
  validateParams(customerIdParamSchema),
  validateQuery(customerHistoryQuerySchema),
  getCustomerAuditLogsHandler
);

customersRouter.patch(
  '/:id/status',
  verifyCsrf,
  requirePermission('customers:update_status'),
  validateParams(customerIdParamSchema),
  validateBody(updateCustomerStatusSchema),
  updateCustomerStatusHandler
);

customersRouter.post(
  '/:id/resend-verification',
  verifyCsrf,
  authRateLimiter,
  requirePermission('customers:resend_verification'),
  validateParams(customerIdParamSchema),
  resendCustomerVerificationHandler
);

export default customersRouter;
