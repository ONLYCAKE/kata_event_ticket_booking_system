import { Booking, BookingStatus, Prisma } from '@prisma/client';
import { prisma } from '../../shared/prisma';

export async function decrementEventSeatsIfAvailable(
  tx: Prisma.TransactionClient,
  eventId: string,
  tickets: number,
  now: Date
): Promise<number> {
  const result = await tx.event.updateMany({
    where: {
      id: eventId,
      availableSeats: { gte: tickets },
      startsAt: { gt: now },
    },
    data: {
      availableSeats: { decrement: tickets },
    },
  });

  return result.count;
}

export async function findEventForBookingTx(tx: Prisma.TransactionClient, eventId: string) {
  return tx.event.findUnique({
    where: { id: eventId },
    select: {
      id: true,
      name: true,
      startsAt: true,
      ticketPrice: true,
      availableSeats: true,
    },
  });
}

export async function createBookingRecord(
  tx: Prisma.TransactionClient,
  data: {
    userId: string;
    eventId: string;
    tickets: number;
    totalPrice: Prisma.Decimal;
  }
): Promise<Booking> {
  return tx.booking.create({
    data: {
      userId: data.userId,
      eventId: data.eventId,
      tickets: data.tickets,
      totalPrice: data.totalPrice,
      status: BookingStatus.CONFIRMED,
    },
  });
}

export async function findUserBookings(options: {
  userId: string;
  page: number;
  limit: number;
  status?: BookingStatus;
}) {
  const where: Prisma.BookingWhereInput = {
    userId: options.userId,
    ...(options.status ? { status: options.status } : {}),
  };
  const skip = (options.page - 1) * options.limit;

  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
      skip,
      take: options.limit,
      select: {
        id: true,
        tickets: true,
        totalPrice: true,
        status: true,
        bookedAt: true,
        cancelledAt: true,
        event: {
          select: {
            id: true,
            eventCode: true,
            name: true,
            venue: true,
            startsAt: true,
          },
        },
      },
    }),
    prisma.booking.count({ where }),
  ]);

  return { bookings, total };
}

export interface LockedEventRow {
  id: string;
  name: string;
  startsAt: Date;
  availableSeats: number;
}

export async function lockEventForBookingTx(
  tx: Prisma.TransactionClient,
  bookingId: string
): Promise<LockedEventRow | null> {
  const rows = await tx.$queryRaw<LockedEventRow[]>`
    SELECT e."id", e."name", e."startsAt", e."availableSeats"
    FROM "events" e
    INNER JOIN "bookings" b ON b."eventId" = e."id"
    WHERE b."id" = ${bookingId}::uuid
    FOR UPDATE OF e
  `;

  return rows[0] ?? null;
}

export async function findBookingByIdTx(tx: Prisma.TransactionClient, bookingId: string) {
  return tx.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      userId: true,
      eventId: true,
      tickets: true,
      status: true,
    },
  });
}

export async function markBookingCancelledIfConfirmedTx(
  tx: Prisma.TransactionClient,
  bookingId: string,
  cancelledAt: Date
): Promise<number> {
  const result = await tx.booking.updateMany({
    where: {
      id: bookingId,
      status: BookingStatus.CONFIRMED,
    },
    data: {
      status: BookingStatus.CANCELLED,
      cancelledAt,
    },
  });

  return result.count;
}

export async function restoreEventSeatsTx(
  tx: Prisma.TransactionClient,
  eventId: string,
  tickets: number
) {
  return tx.event.update({
    where: { id: eventId },
    data: {
      availableSeats: { increment: tickets },
    },
    select: {
      id: true,
      name: true,
      availableSeats: true,
    },
  });
}
