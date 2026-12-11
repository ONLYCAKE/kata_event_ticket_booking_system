import { z } from 'zod';

const EVENT_CODE_REGEX = /^[A-Za-z0-9_-]{3,50}$/;
const DECIMAL_PRICE_REGEX = /^\d+(\.\d{1,2})?$/;

export const eventFormSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .regex(EVENT_CODE_REGEX, 'Event code must be 3-50 alphanumeric, hyphen, or underscore chars'),
  name: z.string().trim().min(1, 'Event name is required').max(150, 'Event name is too long'),
  venue: z.string().trim().min(1, 'Venue is required').max(150, 'Venue is too long'),
  category: z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']),
  eventDate: z.string().min(1, 'Event date is required'),
  eventTime: z.string().min(1, 'Event time is required'),
  checkInOpensDate: z.string().optional(),
  checkInOpensTime: z.string().optional(),
  checkInClosesDate: z.string().optional(),
  checkInClosesTime: z.string().optional(),
  ticketPrice: z
    .string()
    .trim()
    .regex(DECIMAL_PRICE_REGEX, 'Ticket price must be a non-negative decimal (e.g. 999.00)'),
  availableSeats: z
    .number({ invalid_type_error: 'Available seats must be an integer' })
    .int('Available seats must be a whole number')
    .min(0, 'Available seats cannot be negative'),
})
.superRefine((data, ctx) => {
  const hasAnyCheckIn = Boolean(
    data.checkInOpensDate ||
      data.checkInOpensTime ||
      data.checkInClosesDate ||
      data.checkInClosesTime
  );
  if (!hasAnyCheckIn) return;

  if (!data.checkInOpensDate || !data.checkInOpensTime) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Check-in opening date and time are required when configuring check-in',
      path: ['checkInOpensDate'],
    });
  }
  if (!data.checkInClosesDate || !data.checkInClosesTime) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Check-in closing date and time are required when configuring check-in',
      path: ['checkInClosesDate'],
    });
  }
  if (
    data.checkInOpensDate &&
    data.checkInOpensTime &&
    data.checkInClosesDate &&
    data.checkInClosesTime &&
    data.eventDate &&
    data.eventTime
  ) {
    const opensAt = new Date(`${data.checkInOpensDate}T${data.checkInOpensTime}:00`).getTime();
    const closesAt = new Date(`${data.checkInClosesDate}T${data.checkInClosesTime}:00`).getTime();
    const startsAt = new Date(`${data.eventDate}T${data.eventTime}:00`).getTime();

    if (opensAt >= closesAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Check-in opening time must be earlier than closing time',
        path: ['checkInOpensDate'],
      });
    }
    if (opensAt >= startsAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Check-in opening time must be earlier than event start time',
        path: ['checkInOpensDate'],
      });
    }
    if (closesAt > startsAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Check-in closing time must be at or before event start time',
        path: ['checkInClosesDate'],
      });
    }
  }
});

export const addSeatsFormSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Enter a valid whole number of seats' })
    .int('Seat count must be a whole number')
    .min(1, 'Must add at least 1 seat')
    .max(100000, 'Seat count exceeds maximum allowed'),
});

export type EventFormValues = z.infer<typeof eventFormSchema>;
export type AddSeatsFormValues = z.infer<typeof addSeatsFormSchema>;

export function combineDateAndTimeToIso(dateStr: string, timeStr: string): string {
  const combined = new Date(`${dateStr}T${timeStr}:00`);
  return combined.toISOString();
}

export function splitIsoToDateAndTime(isoString: string): { eventDate: string; eventTime: string } {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return { eventDate: '', eventTime: '' };
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return {
    eventDate: `${year}-${month}-${day}`,
    eventTime: `${hours}:${minutes}`,
  };
}
