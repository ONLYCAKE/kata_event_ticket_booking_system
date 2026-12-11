import { Booking, BookingStatus, Prisma } from '@prisma/client';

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

