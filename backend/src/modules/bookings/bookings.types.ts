import { BookingStatus } from '@prisma/client';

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

