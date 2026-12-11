import { EventCategory, TicketStatus } from '@prisma/client';

export interface MyTicketDto {
  id: string;
  ticketNumber: string;
  status: TicketStatus;
  issuedAt: string;
  checkedInAt: string | null;
  bookingId: string;
  qrToken?: string | null;
  event: {
    id: string;
    eventCode: string;
    name: string;
    category: EventCategory;
    venue: string;
    startsAt: string;
    checkInOpensAt: string | null;
    checkInClosesAt: string | null;
  };
}

export type TicketVerificationOutcome =
  | 'VALID'
  | 'ALREADY_USED'
  | 'CANCELLED'
  | 'INVALID'
  | 'WRONG_EVENT'
  | 'NOT_YET_OPEN'
  | 'CHECK_IN_CLOSED'
  | 'WINDOW_NOT_CONFIGURED';

export interface VerifyTicketResult {
  outcome: TicketVerificationOutcome;
  message: string;
  ticket?: {
    id: string;
    ticketNumber: string;
    status: TicketStatus;
    checkedInAt: string | null;
  };
  event?: {
    id: string;
    eventCode: string;
    name: string;
    startsAt: string;
    checkInOpensAt: string | null;
    checkInClosesAt: string | null;
  };
}

export interface CheckInTicketResult {
  outcome: 'SUCCESS';
  message: string;
  ticket: {
    id: string;
    ticketNumber: string;
    status: TicketStatus;
    checkedInAt: string;
  };
  event: {
    id: string;
    eventCode: string;
    name: string;
  };
}

