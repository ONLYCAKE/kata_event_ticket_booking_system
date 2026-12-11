import { TicketStatus } from '@prisma/client';
import { AppError } from '../../shared/errors/AppError';
import { prisma } from '../../shared/prisma';
import { decryptQrToken } from './ticket-crypto';
import { hashQrToken } from './ticket-token';
import { findTicketById, findTicketsByUserId } from './tickets.repository';
import {
  CheckInTicketResult,
  MyTicketDto,
  TicketVerificationOutcome,
  VerifyTicketResult,
} from './tickets.types';

function mapTicketRecord(
  record: NonNullable<Awaited<ReturnType<typeof findTicketById>>>,
  includeQrToken = false
): MyTicketDto {
  const { event } = record.booking;
  const qrToken =
    includeQrToken && record.encryptedToken ? decryptQrToken(record.encryptedToken) : null;
  return {
    id: record.id,
    ticketNumber: record.ticketNumber,
    status: record.status,
    issuedAt: record.issuedAt.toISOString(),
    checkedInAt: record.checkedInAt ? record.checkedInAt.toISOString() : null,
    bookingId: record.bookingId,
    ...(qrToken ? { qrToken } : {}),
    event: {
      id: event.id,
      eventCode: event.eventCode,
      name: event.name,
      category: event.category,
      venue: event.venue,
      startsAt: event.startsAt.toISOString(),
      checkInOpensAt: event.checkInOpensAt ? event.checkInOpensAt.toISOString() : null,
      checkInClosesAt: event.checkInClosesAt ? event.checkInClosesAt.toISOString() : null,
    },
  };
}

export async function getMyTickets(userId: string): Promise<MyTicketDto[]> {
  const records = await findTicketsByUserId(userId);
  return records.map((r) => mapTicketRecord(r));
}

export async function getMyTicketById(params: {
  userId: string;
  ticketId: string;
}): Promise<MyTicketDto> {
  const record = await findTicketById(params.ticketId);
  if (!record) {
    throw new AppError({
      statusCode: 404,
      code: 'TICKET_NOT_FOUND',
      message: 'The requested ticket was not found.',
    });
  }

  if (record.booking.userId !== params.userId) {
    throw new AppError({
      statusCode: 403,
      code: 'TICKET_NOT_OWNED',
      message: 'You do not have permission to view this ticket.',
    });
  }

  return mapTicketRecord(record, true);
}

function evaluateTicketForEvent(params: {
  ticket: {
    id: string;
    ticketNumber: string;
    status: TicketStatus;
    checkedInAt: Date | null;
    booking: {
      event: {
        id: string;
        eventCode: string;
        name: string;
        startsAt: Date;
        checkInOpensAt: Date | null;
        checkInClosesAt: Date | null;
      };
    };
  } | null;
  selectedEventId: string;
  now: Date;
}): VerifyTicketResult {
  const { ticket, selectedEventId, now } = params;
  if (!ticket) {
    return {
      outcome: 'INVALID',
      message: 'QR token is not recognized.',
    };
  }

  const event = ticket.booking.event;
  const eventSummary = {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    startsAt: event.startsAt.toISOString(),
    checkInOpensAt: event.checkInOpensAt ? event.checkInOpensAt.toISOString() : null,
    checkInClosesAt: event.checkInClosesAt ? event.checkInClosesAt.toISOString() : null,
  };
  const ticketSummary = {
    id: ticket.id,
    ticketNumber: ticket.ticketNumber,
    status: ticket.status,
    checkedInAt: ticket.checkedInAt ? ticket.checkedInAt.toISOString() : null,
  };

  if (event.id !== selectedEventId) {
    return {
      outcome: 'WRONG_EVENT',
      message: 'This ticket belongs to a different event.',
      ticket: ticketSummary,
      event: eventSummary,
    };
  }

  if (ticket.status === TicketStatus.CANCELLED) {
    return {
      outcome: 'CANCELLED',
      message: 'This ticket has been cancelled.',
      ticket: ticketSummary,
      event: eventSummary,
    };
  }

  if (ticket.status === TicketStatus.USED) {
    return {
      outcome: 'ALREADY_USED',
      message: 'This ticket has already been checked in.',
      ticket: ticketSummary,
      event: eventSummary,
    };
  }

  if (!event.checkInOpensAt || !event.checkInClosesAt) {
    return {
      outcome: 'WINDOW_NOT_CONFIGURED',
      message: 'Check-in window has not been configured for this event.',
      ticket: ticketSummary,
      event: eventSummary,
    };
  }

  const nowMs = now.getTime();
  if (nowMs < event.checkInOpensAt.getTime()) {
    return {
      outcome: 'NOT_YET_OPEN',
      message: 'Check-in has not opened yet for this event.',
      ticket: ticketSummary,
      event: eventSummary,
    };
  }

  if (nowMs > event.checkInClosesAt.getTime()) {
    return {
      outcome: 'CHECK_IN_CLOSED',
      message: 'The check-in window for this event has closed.',
      ticket: ticketSummary,
      event: eventSummary,
    };
  }

  return {
    outcome: 'VALID',
    message: 'Ticket is valid for check-in.',
    ticket: ticketSummary,
    event: eventSummary,
  };
}

export async function verifyTicketToken(params: {
  token: string;
  eventId: string;
}): Promise<VerifyTicketResult> {
  const tokenHash = hashQrToken(params.token);
  const ticket = await prisma.ticket.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      ticketNumber: true,
      status: true,
      checkedInAt: true,
      booking: {
        select: {
          event: {
            select: {
              id: true,
              eventCode: true,
              name: true,
              startsAt: true,
              checkInOpensAt: true,
              checkInClosesAt: true,
            },
          },
        },
      },
    },
  });

  return evaluateTicketForEvent({
    ticket,
    selectedEventId: params.eventId,
    now: new Date(),
  });
}

function throwOutcomeError(outcome: TicketVerificationOutcome, result: VerifyTicketResult): never {
  throw new AppError({
    statusCode: outcome === 'INVALID' ? 404 : 409,
    code: outcome,
    message: result.message,
    details: [
      {
        field: 'outcome',
        message: result.message,
        ...(result.event ? { event: result.event } : {}),
        ...(result.ticket ? { ticket: result.ticket } : {}),
      },
    ],
  });
}

export async function checkInTicketToken(params: {
  token: string;
  eventId: string;
  adminUserId: string;
}): Promise<CheckInTicketResult> {
  const tokenHash = hashQrToken(params.token);
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    // Lock Event row first, then Ticket row to prevent concurrent window or duplicate check-in races
    await tx.$queryRaw`SELECT id FROM events WHERE id = ${params.eventId}::uuid FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM tickets WHERE "tokenHash" = ${tokenHash} FOR UPDATE`;

    const ticket = await tx.ticket.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        ticketNumber: true,
        status: true,
        checkedInAt: true,
        booking: {
          select: {
            event: {
              select: {
                id: true,
                eventCode: true,
                name: true,
                startsAt: true,
                checkInOpensAt: true,
                checkInClosesAt: true,
              },
            },
          },
        },
      },
    });

    const evaluation = evaluateTicketForEvent({
      ticket,
      selectedEventId: params.eventId,
      now,
    });

    if (evaluation.outcome !== 'VALID' || !ticket) {
      throwOutcomeError(evaluation.outcome, evaluation);
    }

    const updated = await tx.ticket.updateMany({
      where: {
        id: ticket.id,
        status: TicketStatus.ISSUED,
      },
      data: {
        status: TicketStatus.USED,
        checkedInAt: now,
        checkedInByUserId: params.adminUserId,
      },
    });

    if (updated.count !== 1) {
      throw new AppError({
        statusCode: 409,
        code: 'ALREADY_USED',
        message: 'This ticket has already been checked in.',
      });
    }

    return {
      outcome: 'SUCCESS',
      message: 'Ticket checked in successfully.',
      ticket: {
        id: ticket.id,
        ticketNumber: ticket.ticketNumber,
        status: TicketStatus.USED,
        checkedInAt: now.toISOString(),
      },
      event: {
        id: ticket.booking.event.id,
        eventCode: ticket.booking.event.eventCode,
        name: ticket.booking.event.name,
      },
    };
  });
}

