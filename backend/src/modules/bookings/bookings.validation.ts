import { BookingStatus } from '@prisma/client';
import { z } from 'zod';

export const bookTicketsSchema = z
  .object({
    tickets: z
      .number({
        required_error: 'Ticket quantity is required',
        invalid_type_error: 'Ticket quantity must be a positive integer',
      })
      .int('Ticket quantity must be a positive integer')
      .min(1, 'Ticket quantity must be at least 1')
      .max(10000, 'Ticket quantity exceeds maximum allowed per booking'),
  })
  .strict();

export const bookingIdParamSchema = z.object({
  id: z.string().uuid('Booking ID must be a valid UUID'),
});

export const myBookingsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.nativeEnum(BookingStatus).optional(),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type MyBookingsQuery = z.infer<typeof myBookingsQuerySchema>;
