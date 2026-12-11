export type EventCategory = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'CUSTOMER';
  permissions: string[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error: {
    code: string;
    details?: ApiErrorDetail[];
    requiredPermission?: string;
  };
}

export type CheckInWindowStatus = 'NOT_CONFIGURED' | 'NOT_YET_OPEN' | 'OPEN' | 'CLOSED';

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  checkInOpensAt?: string | null;
  checkInClosesAt?: string | null;
  checkInStatus?: CheckInWindowStatus;
  ticketPrice: string;
  availableSeats: number;
}

export interface BookingHistoryItem {
  id: string;
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    startsAt: string;
  };
  tickets: number;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

export type TicketStatus = 'ISSUED' | 'USED' | 'CANCELLED';

export interface IssuedTicketItem {
  id: string;
  ticketNumber: string;
  status: TicketStatus;
  issuedAt: string;
  qrToken: string;
}

export interface CustomerTicketItem {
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

export interface VerifyTicketResponseData {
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

export interface CheckInTicketResponseData {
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

export interface BookTicketsResponseData {
  booking: {
    id: string;
    eventId: string;
    tickets: number;
    totalPrice: string;
    status: BookingStatus;
    bookedAt: string;
  };
  event: {
    id: string;
    name: string;
    availableSeats: number;
  };
  issuedTickets?: IssuedTicketItem[];
}

export interface CancelBookingResponseData {
  booking: {
    id: string;
    status: BookingStatus;
    cancelledAt: string;
  };
  event: {
    id: string;
    name: string;
    availableSeats: number;
  };
}
