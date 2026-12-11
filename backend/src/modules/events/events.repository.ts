import { Event, Prisma } from '@prisma/client';
import { prisma } from '../../shared/prisma';
import { CreateEventInput, EventSearchFilters, UpdateEventInput } from './events.types';

export async function createEventRecord(data: CreateEventInput): Promise<Event> {
  return prisma.event.create({
    data: {
      eventCode: data.eventCode,
      name: data.name,
      venue: data.venue,
      category: data.category,
      startsAt: data.startsAt,
      ticketPrice: new Prisma.Decimal(data.ticketPrice),
      availableSeats: data.availableSeats,
    },
  });
}

export async function findEventById(id: string): Promise<Event | null> {
  return prisma.event.findUnique({ where: { id } });
}

export async function findUpcomingEventRecords(options: {
  now: Date;
  page: number;
  limit: number;
  sortBy: 'startsAt' | 'ticketPrice' | 'name';
  sortOrder: 'asc' | 'desc';
}): Promise<{ events: Event[]; total: number }> {
  const where: Prisma.EventWhereInput = {
    startsAt: { gt: options.now },
  };
  const skip = (options.page - 1) * options.limit;

  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where,
      orderBy: { [options.sortBy]: options.sortOrder },
      skip,
      take: options.limit,
    }),
    prisma.event.count({ where }),
  ]);

  return { events, total };
}

export async function searchEventRecords(
  filters: EventSearchFilters
): Promise<{ events: Event[]; total: number }> {
  const where: Prisma.EventWhereInput = {};

  if (filters.name) {
    where.name = { contains: filters.name, mode: 'insensitive' };
  }
  if (filters.venue) {
    where.venue = { contains: filters.venue, mode: 'insensitive' };
  }
  if (filters.category) {
    where.category = filters.category;
  }
  if (filters.startDate || filters.endDate) {
    where.startsAt = {
      ...(filters.startDate ? { gte: filters.startDate } : {}),
      ...(filters.endDate ? { lte: filters.endDate } : {}),
    };
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.ticketPrice = {
      ...(filters.minPrice !== undefined ? { gte: new Prisma.Decimal(filters.minPrice) } : {}),
      ...(filters.maxPrice !== undefined ? { lte: new Prisma.Decimal(filters.maxPrice) } : {}),
    };
  }

  const skip = (filters.page - 1) * filters.limit;

  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where,
      orderBy: { startsAt: 'asc' },
      skip,
      take: filters.limit,
    }),
    prisma.event.count({ where }),
  ]);

  return { events, total };
}

export async function countBookingsForEvent(eventId: string): Promise<number> {
  return prisma.booking.count({ where: { eventId } });
}

export async function updateEventRecord(id: string, data: UpdateEventInput): Promise<Event> {
  return prisma.event.update({
    where: { id },
    data: {
      eventCode: data.eventCode,
      name: data.name,
      venue: data.venue,
      category: data.category,
      startsAt: data.startsAt,
      ticketPrice: new Prisma.Decimal(data.ticketPrice),
      ...(data.availableSeats !== undefined ? { availableSeats: data.availableSeats } : {}),
    },
  });
}

export async function deleteEventRecord(id: string): Promise<void> {
  await prisma.event.delete({ where: { id } });
}

export async function incrementEventSeatsRecord(id: string, seats: number) {
  return prisma.event.update({
    where: { id },
    data: {
      availableSeats: { increment: seats },
    },
    select: {
      id: true,
      name: true,
      availableSeats: true,
    },
  });
}
