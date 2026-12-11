import { BookingStatus, TicketStatus } from '@prisma/client';
import { env } from '../../config/env';
import { AppError } from '../../shared/errors/AppError';
import { prisma } from '../../shared/prisma';
import { emailService } from '../email/email.service';
import { encryptQrToken } from '../tickets/ticket-crypto';
import { generateSecureQrToken, generateTicketNumber } from '../tickets/ticket-token';
import {
  createBookingRecord,
  decrementEventSeatsIfAvailable,
  findBookingByIdTx,
  findEventForBookingTx,
  findUserBookings,
  lockEventForBookingTx,
  markBookingCancelledIfConfirmedTx,
  restoreEventSeatsTx,
} from './bookings.repository';
import { BookTicketsResult, CancelBookingResult, MyBookingsResult } from './bookings.types';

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

      const issuedTickets = [];
      for (let i = 0; i < params.tickets; i++) {
        const { rawToken, tokenHash } = generateSecureQrToken();
        const ticket = await tx.ticket.create({
          data: {
            bookingId: booking.id,
            ticketNumber: generateTicketNumber(),
            tokenHash,
            encryptedToken: encryptQrToken(rawToken),
            status: TicketStatus.ISSUED,
          },
          select: {
            id: true,
            ticketNumber: true,
            status: true,
            issuedAt: true,
          },
        });
        issuedTickets.push({
          id: ticket.id,
          ticketNumber: ticket.ticketNumber,
          status: ticket.status,
          issuedAt: ticket.issuedAt.toISOString(),
          qrToken: rawToken,
        });
      }

      const [owner, eventMeta] = await Promise.all([
        tx.user.findUnique({
          where: { id: params.userId },
          select: { name: true, email: true },
        }),
        tx.event.findUnique({
          where: { id: event.id },
          select: { venue: true },
        }),
      ]);

      if (owner) {
        await emailService.queueEmail(
          {
            recipient: owner.email,
            subject: `Booking Confirmed: ${event.name}`,
            template: 'BOOKING_CONFIRMATION',
            payload: {
              recipientName: owner.name,
              bookingReference: booking.id.slice(0, 8).toUpperCase(),
              eventName: event.name,
              eventDateTime: event.startsAt.toISOString(),
              venue: eventMeta?.venue ?? 'EventPulse Venue',
              quantity: booking.tickets,
              totalPrice: `₹${booking.totalPrice.toFixed(2)}`,
              supportEmail: env.smtp.fromAddress,
              tickets: issuedTickets.map((t) => ({
                ticketId: t.id,
                ticketNumber: t.ticketNumber,
                ticketUrl: `${env.frontendUrl}/my-tickets/${t.id}`,
              })),
            },
          },
          tx
        );
      }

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
        issuedTickets,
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

export async function getMyBookings(params: {
  userId: string;
  page: number;
  limit: number;
  status?: BookingStatus;
}): Promise<MyBookingsResult> {
  const { bookings, total } = await findUserBookings(params);

  return {
    bookings: bookings.map((b) => ({
      id: b.id,
      event: {
        id: b.event.id,
        eventCode: b.event.eventCode,
        name: b.event.name,
        venue: b.event.venue,
        startsAt: b.event.startsAt.toISOString(),
      },
      tickets: b.tickets,
      totalPrice: b.totalPrice.toFixed(2),
      status: b.status,
      bookedAt: b.bookedAt.toISOString(),
      cancelledAt: b.cancelledAt ? b.cancelledAt.toISOString() : null,
    })),
    meta: {
      page: params.page,
      limit: params.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / params.limit),
    },
  };
}

export async function cancelBooking(params: {
  userId: string;
  bookingId: string;
}): Promise<CancelBookingResult> {
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    // Acquire Event row lock first (Event -> Booking) to prevent deadlocks with concurrent bookings
    const lockedEvent = await lockEventForBookingTx(tx, params.bookingId);
    const booking = await findBookingByIdTx(tx, params.bookingId);

    if (!booking || !lockedEvent) {
      throw new AppError({
        statusCode: 404,
        code: 'BOOKING_NOT_FOUND',
        message: 'The requested booking was not found.',
      });
    }

    if (booking.userId !== params.userId) {
      throw new AppError({
        statusCode: 403,
        code: 'BOOKING_NOT_OWNED',
        message: 'You do not have permission to cancel this booking.',
      });
    }

    if (booking.status === BookingStatus.CANCELLED) {
      throw new AppError({
        statusCode: 409,
        code: 'BOOKING_ALREADY_CANCELLED',
        message: 'This booking has already been cancelled.',
      });
    }

    if (booking.status !== BookingStatus.CONFIRMED) {
      throw new AppError({
        statusCode: 409,
        code: 'BOOKING_NOT_CONFIRMED',
        message: 'Only confirmed bookings can be cancelled.',
      });
    }

    if (lockedEvent.startsAt.getTime() <= now.getTime()) {
      throw new AppError({
        statusCode: 409,
        code: 'EVENT_ALREADY_STARTED',
        message: 'Bookings cannot be cancelled after the event has started.',
      });
    }

    const usedTicketsCount = await tx.ticket.count({
      where: {
        bookingId: booking.id,
        status: TicketStatus.USED,
      },
    });
    if (usedTicketsCount > 0) {
      throw new AppError({
        statusCode: 409,
        code: 'TICKET_ALREADY_USED',
        message: 'Booking cannot be cancelled because one or more tickets have already been used.',
      });
    }

    const updatedCount = await markBookingCancelledIfConfirmedTx(tx, booking.id, now);
    if (updatedCount !== 1) {
      throw new AppError({
        statusCode: 409,
        code: 'BOOKING_ALREADY_CANCELLED',
        message: 'This booking has already been cancelled.',
      });
    }

    await tx.ticket.updateMany({
      where: {
        bookingId: booking.id,
        status: TicketStatus.ISSUED,
      },
      data: {
        status: TicketStatus.CANCELLED,
      },
    });

    const updatedEvent = await restoreEventSeatsTx(tx, lockedEvent.id, booking.tickets);

    return {
      booking: {
        id: booking.id,
        status: BookingStatus.CANCELLED,
        cancelledAt: now.toISOString(),
      },
      event: {
        id: updatedEvent.id,
        name: updatedEvent.name,
        availableSeats: updatedEvent.availableSeats,
      },
    };
  });
}
