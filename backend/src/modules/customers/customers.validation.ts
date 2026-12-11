import { z } from 'zod';

export const customerIdParamSchema = z.object({
  id: z.string().uuid('Customer ID must be a valid UUID'),
});

export const listCustomersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
  status: z.enum(['ALL', 'ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION']).default('ALL'),
  verification: z.enum(['ALL', 'VERIFIED', 'UNVERIFIED']).default('ALL'),
  sortBy: z.enum(['createdAt', 'name', 'bookingCount']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const customerHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type ListCustomersQuery = z.infer<typeof listCustomersQuerySchema>;
export type CustomerHistoryQuery = z.infer<typeof customerHistoryQuerySchema>;

export const updateCustomerStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED']),
  reason: z.string().trim().max(500).optional(),
});

export type UpdateCustomerStatusInput = z.infer<typeof updateCustomerStatusSchema>;
