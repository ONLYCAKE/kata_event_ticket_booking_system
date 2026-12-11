import { BookingStatus } from '@prisma/client';
import { PaginationMeta } from '../events/events.types';

export interface BookingSummaryDto {
  id: string;
  eventId: string;
  tickets: number;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: string;
}

export interface BookedEventSummaryDto {
  id: string;
  name: string;
  availableSeats: number;
}

export interface BookTicketsResult {
  booking: BookingSummaryDto;
  event: BookedEventSummaryDto;
}

export interface MyBookingItemDto {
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

export interface MyBookingsResult {
  bookings: MyBookingItemDto[];
  meta: PaginationMeta;
}

export interface CancelBookingResult {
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
