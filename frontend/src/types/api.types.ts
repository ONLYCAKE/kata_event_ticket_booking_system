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

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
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
