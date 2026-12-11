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

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;

