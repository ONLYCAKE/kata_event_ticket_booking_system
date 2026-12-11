import { apiClient } from '../../../services/api-client';
import { ApiSuccessResponse } from '../../../types/api.types';

export async function verifyEmail(token: string): Promise<{ outcome: string; message: string }> {
  const response = await apiClient.post<ApiSuccessResponse<{ outcome: string; message: string }>>(
    '/auth/verify-email',
    { token }
  );
  return response.data.data;
}

export async function resendVerification(email: string): Promise<{ message: string }> {
  const response = await apiClient.post<ApiSuccessResponse<{ message: string }>>(
    '/auth/resend-verification',
    { email }
  );
  return response.data.data;
}
