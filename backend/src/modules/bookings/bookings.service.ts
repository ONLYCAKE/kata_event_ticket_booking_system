import { AppError } from '../../shared/errors/AppError';
import { prisma } from '../../shared/prisma';
import {
  createBookingRecord,
  decrementEventSeatsIfAvailable,
  findEventForBookingTx,
} from './bookings.repository';
import { BookTicketsResult } from './bookings.types';

export async function bookEventTickets(params: {
  userId: string;
  eventId: string;
  tickets: number;
}): Promise<BookTicketsResult> {
  const now = new Date();

  try {
    return await prisma.$transaction(async (tx) => {
      const updatedCount = await decrementEventSeatsIfAvailable(
        tx,
        params.eventId,
        params.tickets,
        now
      );

      const event = await findEventForBookingTx(tx, params.eventId);

      if (updatedCount === 0) {
        if (!event) {
          throw new AppError({
            statusCode: 404,
            code: 'EVENT_NOT_FOUND',
            message: 'The requested event was not found.',
          });
        }

        if (event.startsAt.getTime() <= now.getTime()) {
          throw new AppError({
            statusCode: 409,
            code: 'EVENT_ALREADY_STARTED',
            message: 'Tickets cannot be booked for an event that has already started.',
          });
        }

        throw new AppError({
          statusCode: 409,
          code: 'INSUFFICIENT_SEATS',
          message: 'Not enough seats are available for this booking.',
        });
      }

      if (!event) {
        throw new AppError({
          statusCode: 404,
          code: 'EVENT_NOT_FOUND',
          message: 'The requested event was not found.',
        });
      }

      const totalPrice = event.ticketPrice.mul(params.tickets);

      const booking = await createBookingRecord(tx, {
        userId: params.userId,
        eventId: event.id,
        tickets: params.tickets,
        totalPrice,
      });

      return {
        booking: {
          id: booking.id,
          eventId: booking.eventId,
          tickets: booking.tickets,
          totalPrice: booking.totalPrice.toFixed(2),
          status: booking.status,
          bookedAt: booking.bookedAt.toISOString(),
        },
        event: {
          id: event.id,
          name: event.name,
          availableSeats: event.availableSeats,
        },
      };
    });
  } catch (err) {
    if (err instanceof AppError) {
      console.warn(
        `Booking rejected (eventId=${params.eventId}, code=${err.code}, status=${err.statusCode})`
      );
    }
    throw err;
  }
}

