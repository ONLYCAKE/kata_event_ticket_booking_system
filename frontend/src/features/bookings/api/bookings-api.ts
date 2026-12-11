import { apiClient } from '../../../services/api-client';
import {
  ApiSuccessResponse,
  BookingHistoryItem,
  BookTicketsResponseData,
  CancelBookingResponseData,
  PaginationMeta,
} from '../../../types/api.types';

export async function bookEventTickets(
  eventId: string,
  tickets: number
): Promise<BookTicketsResponseData> {
  const response = await apiClient.post<ApiSuccessResponse<BookTicketsResponseData>>(
    `/events/${eventId}/book`,
    { tickets }
  );
  return response.data.data;
}

export async function fetchMyBookings(
  page = 1,
  limit = 10,
  signal?: AbortSignal
): Promise<{ bookings: BookingHistoryItem[]; meta: PaginationMeta }> {
  const response = await apiClient.get<ApiSuccessResponse<BookingHistoryItem[]>>('/bookings/me', {
    params: { page, limit },
    signal,
  });

  return {
    bookings: response.data.data,
    meta: response.data.meta ?? { page, limit, total: 0, totalPages: 0 },
  };
}

export async function cancelUserBooking(bookingId: string): Promise<CancelBookingResponseData> {
  const response = await apiClient.post<ApiSuccessResponse<CancelBookingResponseData>>(
    `/bookings/${bookingId}/cancel`
  );
  return response.data.data;
}
