import { apiClient } from '../../../services/api-client';
import {
  ApiSuccessResponse,
  EventCategory,
  EventItem,
  PaginationMeta,
} from '../../../types/api.types';

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedEventsResponse {
  events: EventItem[];
  meta: PaginationMeta;
}

export async function fetchUpcomingEvents(
  page = 1,
  limit = 9,
  signal?: AbortSignal
): Promise<PaginatedEventsResponse> {
  const response = await apiClient.get<ApiSuccessResponse<EventItem[]>>('/events', {
    params: { page, limit, sortBy: 'startsAt', sortOrder: 'asc' },
    signal,
  });

  return {
    events: response.data.data,
    meta: response.data.meta ?? { page, limit, total: 0, totalPages: 0 },
  };
}

export async function searchEvents(
  params: EventSearchParams,
  signal?: AbortSignal
): Promise<PaginatedEventsResponse> {
  const cleanParams: Record<string, string | number> = {
    page: params.page ?? 1,
    limit: params.limit ?? 9,
  };

  if (params.name?.trim()) cleanParams.name = params.name.trim();
  if (params.venue?.trim()) cleanParams.venue = params.venue.trim();
  if (params.category) cleanParams.category = params.category;
  if (params.startDate) cleanParams.startDate = new Date(params.startDate).toISOString();
  if (params.endDate) cleanParams.endDate = new Date(params.endDate).toISOString();
  if (params.minPrice?.trim()) cleanParams.minPrice = params.minPrice.trim();
  if (params.maxPrice?.trim()) cleanParams.maxPrice = params.maxPrice.trim();

  const response = await apiClient.get<ApiSuccessResponse<EventItem[]>>('/events/search', {
    params: cleanParams,
    signal,
  });

  return {
    events: response.data.data,
    meta: response.data.meta ?? {
      page: Number(cleanParams.page),
      limit: Number(cleanParams.limit),
      total: 0,
      totalPages: 0,
    },
  };
}

export async function fetchEventById(id: string, signal?: AbortSignal): Promise<EventItem> {
  const response = await apiClient.get<ApiSuccessResponse<{ event: EventItem }>>(`/events/${id}`, {
    signal,
  });
  return response.data.data.event;
}
