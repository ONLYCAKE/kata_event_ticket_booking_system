import { EventCategory } from '@prisma/client';
import { z } from 'zod';

const EVENT_CODE_REGEX = /^[A-Za-z0-9_-]{3,50}$/;
const DECIMAL_PRICE_REGEX = /^\d+(\.\d{1,2})?$/;

const ticketPriceSchema = z
  .union([z.number(), z.string()])
  .transform((val) => (typeof val === 'number' ? val.toString() : val.trim()))
  .refine((val) => DECIMAL_PRICE_REGEX.test(val), {
    message: 'Ticket price must be a non-negative decimal with up to 2 decimal places',
  });

const eventCategorySchema = z.nativeEnum(EventCategory);

const isoDateTimeSchema = z
  .string()
  .datetime({ message: 'Date must be a valid ISO 8601 UTC timestamp' })
  .transform((val) => new Date(val));

export const eventIdParamSchema = z.object({
  id: z.string().uuid('Event ID must be a valid UUID'),
});

export const createEventSchema = z
  .object({
    eventCode: z
      .string()
      .trim()
      .regex(EVENT_CODE_REGEX, 'Event code must be 3-50 alphanumeric, hyphen, or underscore chars'),
    name: z.string().trim().min(1, 'Event name is required').max(150, 'Event name is too long'),
    venue: z.string().trim().min(1, 'Venue is required').max(150, 'Venue is too long'),
    category: eventCategorySchema,
    startsAt: isoDateTimeSchema.refine((date) => date.getTime() > Date.now(), {
      message: 'Event start time must be in the future',
    }),
    checkInOpensAt: isoDateTimeSchema.nullable().optional(),
    checkInClosesAt: isoDateTimeSchema.nullable().optional(),
    ticketPrice: ticketPriceSchema,
    availableSeats: z
      .number()
      .int('Available seats must be an integer')
      .min(0, 'Available seats cannot be negative'),
  })
  .strip()
  .superRefine((data, ctx) => {
    const hasOpen = Boolean(data.checkInOpensAt);
    const hasClose = Boolean(data.checkInClosesAt);
    if (hasOpen !== hasClose) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Both check-in opening and closing timestamps must be configured together',
        path: [hasOpen ? 'checkInClosesAt' : 'checkInOpensAt'],
      });
      return;
    }
    if (data.checkInOpensAt && data.checkInClosesAt) {
      if (data.checkInOpensAt.getTime() >= data.checkInClosesAt.getTime()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Check-in opening time must be earlier than closing time',
          path: ['checkInOpensAt'],
        });
      }
      if (data.checkInOpensAt.getTime() >= data.startsAt.getTime()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Check-in opening time must be earlier than event start time',
          path: ['checkInOpensAt'],
        });
      }
      if (data.checkInClosesAt.getTime() > data.startsAt.getTime()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Check-in closing time must be at or before event start time',
          path: ['checkInClosesAt'],
        });
      }
    }
  });

export const updateEventSchema = z
  .object({
    eventCode: z
      .string()
      .trim()
      .regex(EVENT_CODE_REGEX, 'Event code must be 3-50 alphanumeric, hyphen, or underscore chars'),
    name: z.string().trim().min(1, 'Event name is required').max(150, 'Event name is too long'),
    venue: z.string().trim().min(1, 'Venue is required').max(150, 'Venue is too long'),
    category: eventCategorySchema,
    startsAt: isoDateTimeSchema,
    checkInOpensAt: isoDateTimeSchema.nullable().optional(),
    checkInClosesAt: isoDateTimeSchema.nullable().optional(),
    ticketPrice: ticketPriceSchema,
    availableSeats: z
      .number()
      .int('Available seats must be an integer')
      .min(0, 'Available seats cannot be negative')
      .optional(),
  })
  .strip()
  .superRefine((data, ctx) => {
    const hasOpen = Boolean(data.checkInOpensAt);
    const hasClose = Boolean(data.checkInClosesAt);
    if (hasOpen !== hasClose) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Both check-in opening and closing timestamps must be configured together',
        path: [hasOpen ? 'checkInClosesAt' : 'checkInOpensAt'],
      });
      return;
    }
    if (data.checkInOpensAt && data.checkInClosesAt) {
      if (data.checkInOpensAt.getTime() >= data.checkInClosesAt.getTime()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Check-in opening time must be earlier than closing time',
          path: ['checkInOpensAt'],
        });
      }
      if (data.checkInOpensAt.getTime() >= data.startsAt.getTime()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Check-in opening time must be earlier than event start time',
          path: ['checkInOpensAt'],
        });
      }
      if (data.checkInClosesAt.getTime() > data.startsAt.getTime()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Check-in closing time must be at or before event start time',
          path: ['checkInClosesAt'],
        });
      }
    }
  });

const paginationBaseSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const upcomingEventsQuerySchema = paginationBaseSchema.extend({
  sortBy: z.enum(['startsAt', 'ticketPrice', 'name']).default('startsAt'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

const optionalPriceQuerySchema = z
  .string()
  .trim()
  .refine((val) => DECIMAL_PRICE_REGEX.test(val), {
    message: 'Price filter must be a non-negative decimal',
  })
  .optional();

export const searchEventsQuerySchema = paginationBaseSchema
  .extend({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: eventCategorySchema.optional(),
    startDate: isoDateTimeSchema.optional(),
    endDate: isoDateTimeSchema.optional(),
    minPrice: optionalPriceQuerySchema,
    maxPrice: optionalPriceQuerySchema,
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return data.startDate.getTime() <= data.endDate.getTime();
      }
      return true;
    },
    {
      message: 'startDate cannot be later than endDate',
      path: ['startDate'],
    }
  )
  .refine(
    (data) => {
      if (data.minPrice !== undefined && data.maxPrice !== undefined) {
        return Number(data.minPrice) <= Number(data.maxPrice);
      }
      return true;
    },
    {
      message: 'minPrice cannot be greater than maxPrice',
      path: ['minPrice'],
    }
  );

export const addSeatsSchema = z
  .object({
    seats: z
      .number({
        required_error: 'Seat count is required',
        invalid_type_error: 'Seat count must be a positive integer',
      })
      .int('Seat count must be a positive integer')
      .min(1, 'Seat count must be at least 1')
      .max(100000, 'Seat count exceeds maximum allowed per operation'),
  })
  .strict();

export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
