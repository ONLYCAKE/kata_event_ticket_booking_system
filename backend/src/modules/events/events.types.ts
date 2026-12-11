import { EventCategory } from '@prisma/client';

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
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
  ticketPrice: string;
  availableSeats: number;
}

export interface UpdateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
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
