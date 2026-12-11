import { EventCategory } from '@prisma/client';

export type CheckInWindowStatus = 'NOT_CONFIGURED' | 'NOT_YET_OPEN' | 'OPEN' | 'CLOSED';

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  checkInOpensAt: string | null;
  checkInClosesAt: string | null;
  checkInStatus: CheckInWindowStatus;
  ticketPrice: string;
  availableSeats: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedEventsResult {
  events: EventDto[];
  meta: PaginationMeta;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  checkInOpensAt?: Date | null;
  checkInClosesAt?: Date | null;
  ticketPrice: string;
  availableSeats: number;
}

export interface UpdateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  checkInOpensAt?: Date | null;
  checkInClosesAt?: Date | null;
  ticketPrice: string;
  availableSeats?: number;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: EventCategory;
  startDate?: Date;
  endDate?: Date;
  minPrice?: string;
  maxPrice?: string;
  page: number;
  limit: number;
}
