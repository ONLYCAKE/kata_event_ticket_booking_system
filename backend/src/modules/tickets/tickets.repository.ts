import { prisma } from '../../shared/prisma';

const TICKET_SELECT = {
  id: true,
  ticketNumber: true,
  encryptedToken: true,
  status: true,
  issuedAt: true,
  checkedInAt: true,
  bookingId: true,
  booking: {
    select: {
      userId: true,
      event: {
        select: {
          id: true,
          eventCode: true,
          name: true,
          category: true,
          venue: true,
          startsAt: true,
          checkInOpensAt: true,
          checkInClosesAt: true,
        },
      },
    },
  },
} as const;

export async function findTicketsByUserId(userId: string) {
  return prisma.ticket.findMany({
    where: {
      booking: {
        userId,
      },
    },
    select: TICKET_SELECT,
    orderBy: {
      issuedAt: 'desc',
    },
  });
}

export async function findTicketById(ticketId: string) {
  return prisma.ticket.findUnique({
    where: { id: ticketId },
    select: TICKET_SELECT,
  });
}

