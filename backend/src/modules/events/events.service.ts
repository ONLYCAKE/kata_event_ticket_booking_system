import { Event, Prisma } from '@prisma/client';
import { AppError } from '../../shared/errors/AppError';
import {
  countBookingsForEvent,
  createEventRecord,
  deleteEventRecord,
  findEventById,
  findUpcomingEventRecords,
  incrementEventSeatsRecord,
  searchEventRecords,
  updateEventRecord,
} from './events.repository';
import {
  CheckInWindowStatus,
  CreateEventInput,
  EventDto,
  EventSearchFilters,
  PaginatedEventsResult,
  UpdateEventInput,
} from './events.types';

export function computeCheckInStatus(
  checkInOpensAt: Date | null,
  checkInClosesAt: Date | null,
  now: Date = new Date()
): CheckInWindowStatus {
  if (!checkInOpensAt || !checkInClosesAt) return 'NOT_CONFIGURED';
  const nowMs = now.getTime();
  if (nowMs < checkInOpensAt.getTime()) return 'NOT_YET_OPEN';
  if (nowMs > checkInClosesAt.getTime()) return 'CLOSED';
  return 'OPEN';
}

function toEventDto(event: Event): EventDto {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    checkInOpensAt: event.checkInOpensAt ? event.checkInOpensAt.toISOString() : null,
    checkInClosesAt: event.checkInClosesAt ? event.checkInClosesAt.toISOString() : null,
    checkInStatus: computeCheckInStatus(event.checkInOpensAt, event.checkInClosesAt),
    ticketPrice: event.ticketPrice.toFixed(2),
    availableSeats: event.availableSeats,
  };
}

function isUniqueConstraintError(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
}

export async function createEvent(input: CreateEventInput): Promise<EventDto> {
  try {
    const created = await createEventRecord(input);
    return toEventDto(created);
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      throw new AppError({
        statusCode: 409,
        code: 'EVENT_CODE_ALREADY_EXISTS',
        message: 'An event with this event code already exists.',
      });
    }
    throw err;
  }
}

export async function getUpcomingEvents(options: {
  page: number;
  limit: number;
  sortBy: 'startsAt' | 'ticketPrice' | 'name';
  sortOrder: 'asc' | 'desc';
}): Promise<PaginatedEventsResult> {
  const { events, total } = await findUpcomingEventRecords({
    now: new Date(),
    ...options,
  });

  return {
    events: events.map(toEventDto),
    meta: {
      page: options.page,
      limit: options.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / options.limit),
    },
  };
}

export async function searchEvents(filters: EventSearchFilters): Promise<PaginatedEventsResult> {
  const { events, total } = await searchEventRecords(filters);

  return {
    events: events.map(toEventDto),
    meta: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / filters.limit),
    },
  };
}

export async function getEventById(id: string): Promise<EventDto> {
  const event = await findEventById(id);
  if (!event) {
    throw new AppError({
      statusCode: 404,
      code: 'EVENT_NOT_FOUND',
      message: 'The requested event was not found.',
    });
  }

  return toEventDto(event);
}

export async function updateEvent(id: string, input: UpdateEventInput): Promise<EventDto> {
  const existing = await findEventById(id);
  if (!existing) {
    throw new AppError({
      statusCode: 404,
      code: 'EVENT_NOT_FOUND',
      message: 'The requested event was not found.',
    });
  }

  if (input.availableSeats !== undefined && input.availableSeats !== existing.availableSeats) {
    const bookingCount = await countBookingsForEvent(id);
    if (bookingCount > 0) {
      throw new AppError({
        statusCode: 409,
        code: 'CONFLICT',
        message: 'Cannot overwrite availableSeats directly when bookings exist.',
      });
    }
  }

  try {
    const updated = await updateEventRecord(id, input);
    return toEventDto(updated);
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      throw new AppError({
        statusCode: 409,
        code: 'EVENT_CODE_ALREADY_EXISTS',
        message: 'An event with this event code already exists.',
      });
    }
    throw err;
  }
}

export async function deleteEvent(id: string): Promise<void> {
  const existing = await findEventById(id);
  if (!existing) {
    throw new AppError({
      statusCode: 404,
      code: 'EVENT_NOT_FOUND',
      message: 'The requested event was not found.',
    });
  }

  const bookingCount = await countBookingsForEvent(id);
  if (bookingCount > 0) {
    throw new AppError({
      statusCode: 409,
      code: 'EVENT_HAS_BOOKINGS',
      message: 'This event cannot be deleted because booking records exist.',
    });
  }

  await deleteEventRecord(id);
}

export async function addSeatsToEvent(
  id: string,
  seats: number
): Promise<{ id: string; name: string; availableSeats: number }> {
  try {
    return await incrementEventSeatsRecord(id, seats);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      throw new AppError({
        statusCode: 404,
        code: 'EVENT_NOT_FOUND',
        message: 'The requested event was not found.',
      });
    }
    throw err;
  }
}
