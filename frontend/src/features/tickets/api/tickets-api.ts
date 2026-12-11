import { apiClient } from '../../../services/api-client';
import {
  ApiSuccessResponse,
  CheckInTicketResponseData,
  CustomerTicketItem,
  VerifyTicketResponseData,
} from '../../../types/api.types';

export async function fetchMyTickets(signal?: AbortSignal): Promise<CustomerTicketItem[]> {
  const response = await apiClient.get<ApiSuccessResponse<{ tickets: CustomerTicketItem[] }>>(
    '/tickets/me',
    { signal }
  );
  return response.data.data.tickets;
}

export async function fetchMyTicketById(
  ticketId: string,
  signal?: AbortSignal
): Promise<CustomerTicketItem> {
  const response = await apiClient.get<ApiSuccessResponse<{ ticket: CustomerTicketItem }>>(
    `/tickets/${ticketId}`,
    { signal }
  );
  return response.data.data.ticket;
}

export async function verifyTicketToken(payload: {
  token: string;
  eventId: string;
}): Promise<VerifyTicketResponseData> {
  const response = await apiClient.post<ApiSuccessResponse<VerifyTicketResponseData>>(
    '/tickets/verify',
    payload
  );
  return response.data.data;
}

export async function checkInTicketToken(payload: {
  token: string;
  eventId: string;
}): Promise<CheckInTicketResponseData> {
  const response = await apiClient.post<ApiSuccessResponse<CheckInTicketResponseData>>(
    '/tickets/check-in',
    payload
  );
  return response.data.data;
}
