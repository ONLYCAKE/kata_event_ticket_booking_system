import { apiClient } from '../../../services/api-client';
import { ApiSuccessResponse } from '../../../types/api.types';

export type EffectiveCustomerStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED';

export interface AdminCustomerListItem {
  id: string;
  name: string;
  email: string;
  accountStatus: AccountStatus;
  effectiveStatus: EffectiveCustomerStatus;
  emailVerifiedAt: string | null;
  createdAt: string;
  bookingCount: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminCustomerListResponse {
  items: AdminCustomerListItem[];
  pagination: PaginationMeta;
}

export interface AdminCustomerDetails {
  profile: {
    id: string;
    name: string;
    email: string;
    accountStatus: AccountStatus;
    effectiveStatus: EffectiveCustomerStatus;
    emailVerifiedAt: string | null;
    suspendedAt: string | null;
    suspendedReason: string | null;
    createdAt: string;
  };
  bookingSummary: {
    totalBookings: number;
    confirmedBookings: number;
    cancelledBookings: number;
  };
  ticketSummary: {
    totalTickets: number;
    usedTickets: number;
    cancelledTickets: number;
  };
}

export interface AdminCustomerBookingItem {
  id: string;
  bookingReference: string;
  tickets: number;
  totalPrice: string;
  status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: string;
  cancelledAt: string | null;
  event: {
    id: string;
    name: string;
    eventCode: string;
    startsAt: string;
  };
}

export interface AdminCustomerTicketItem {
  id: string;
  ticketNumber: string;
  status: 'ISSUED' | 'USED' | 'CANCELLED';
  issuedAt: string;
  checkedInAt: string | null;
  event: {
    id: string;
    name: string;
    eventCode: string;
  };
}

export interface AdminCustomerAuditLogItem {
  id: string;
  actorUserId: string;
  action: string;
  reason: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export async function fetchAdminCustomers(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    verification?: string;
    sortBy?: string;
    sortOrder?: string;
  },
  signal?: AbortSignal
): Promise<AdminCustomerListResponse> {
  const res = await apiClient.get<ApiSuccessResponse<AdminCustomerListResponse>>(
    '/admin/customers',
    { params, signal }
  );
  return res.data.data;
}

export async function fetchAdminCustomerDetails(
  id: string,
  signal?: AbortSignal
): Promise<AdminCustomerDetails> {
  const res = await apiClient.get<ApiSuccessResponse<AdminCustomerDetails>>(
    `/admin/customers/${id}`,
    { signal }
  );
  return res.data.data;
}

export async function fetchAdminCustomerBookings(
  id: string,
  page = 1,
  limit = 10,
  signal?: AbortSignal
): Promise<{ items: AdminCustomerBookingItem[]; pagination: PaginationMeta }> {
  const res = await apiClient.get<
    ApiSuccessResponse<{ items: AdminCustomerBookingItem[]; pagination: PaginationMeta }>
  >(`/admin/customers/${id}/bookings`, { params: { page, limit }, signal });
  return res.data.data;
}

export async function fetchAdminCustomerTickets(
  id: string,
  page = 1,
  limit = 10,
  signal?: AbortSignal
): Promise<{ items: AdminCustomerTicketItem[]; pagination: PaginationMeta }> {
  const res = await apiClient.get<
    ApiSuccessResponse<{ items: AdminCustomerTicketItem[]; pagination: PaginationMeta }>
  >(`/admin/customers/${id}/tickets`, { params: { page, limit }, signal });
  return res.data.data;
}

export async function fetchAdminCustomerAuditLogs(
  id: string,
  page = 1,
  limit = 10,
  signal?: AbortSignal
): Promise<{ items: AdminCustomerAuditLogItem[]; pagination: PaginationMeta }> {
  const res = await apiClient.get<
    ApiSuccessResponse<{ items: AdminCustomerAuditLogItem[]; pagination: PaginationMeta }>
  >(`/admin/customers/${id}/audit-logs`, { params: { page, limit }, signal });
  return res.data.data;
}

export async function updateAdminCustomerStatus(
  id: string,
  status: AccountStatus,
  reason?: string
): Promise<{ id: string; accountStatus: AccountStatus; effectiveStatus: EffectiveCustomerStatus }> {
  const res = await apiClient.patch<
    ApiSuccessResponse<{
      id: string;
      accountStatus: AccountStatus;
      effectiveStatus: EffectiveCustomerStatus;
    }>
  >(`/admin/customers/${id}/status`, { status, reason });
  return res.data.data;
}

export async function resendAdminCustomerVerification(id: string): Promise<{ message: string }> {
  const res = await apiClient.post<ApiSuccessResponse<{ message: string }>>(
    `/admin/customers/${id}/resend-verification`
  );
  return res.data.data;
}
