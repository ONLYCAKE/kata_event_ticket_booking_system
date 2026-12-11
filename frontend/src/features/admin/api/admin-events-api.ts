import { apiClient } from '../../../services/api-client';
import { ApiSuccessResponse, EventCategory, EventItem } from '../../../types/api.types';

export interface CreateAdminEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  checkInOpensAt?: string | null;
  checkInClosesAt?: string | null;
  ticketPrice: string;
  availableSeats: number;
}

export interface UpdateAdminEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  checkInOpensAt?: string | null;
  checkInClosesAt?: string | null;
  ticketPrice: string;
}

export async function createAdminEvent(payload: CreateAdminEventPayload): Promise<EventItem> {
  const response = await apiClient.post<ApiSuccessResponse<{ event: EventItem }>>(
    '/events',
    payload
  );
  return response.data.data.event;
}

export async function updateAdminEvent(
  eventId: string,
  payload: UpdateAdminEventPayload
): Promise<EventItem> {
  const response = await apiClient.put<ApiSuccessResponse<{ event: EventItem }>>(
    `/events/${eventId}`,
    payload
  );
  return response.data.data.event;
}

export async function deleteAdminEvent(eventId: string): Promise<void> {
  await apiClient.delete(`/events/${eventId}`);
}

export async function addAdminEventSeats(
  eventId: string,
  seats: number
): Promise<{ id: string; name: string; availableSeats: number }> {
  const response = await apiClient.post<
    ApiSuccessResponse<{ event: { id: string; name: string; availableSeats: number } }>
  >(`/events/${eventId}/add-seats`, { seats });
  return response.data.data.event;
}
