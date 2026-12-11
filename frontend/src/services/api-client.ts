import axios, { AxiosError } from 'axios';
import { ApiErrorDetail, ApiErrorResponse } from '../types/api.types';

const CSRF_COOKIE_NAME = 'csrf_token';
const STATE_CHANGING_METHODS = new Set(['post', 'put', 'patch', 'delete']);

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') {
    return null;
  }

  const parts = document.cookie.split('; ');
  for (const part of parts) {
    const [cookieName, ...rest] = part.split('=');
    if (cookieName === name) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const method = config.method?.toLowerCase();
  if (method && STATE_CHANGING_METHODS.has(method)) {
    const csrfToken = readCookie(CSRF_COOKIE_NAME);
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
  }
  return config;
});

export interface ParsedApiError {
  status?: number;
  code: string;
  message: string;
  details?: ApiErrorDetail[];
  requiredPermission?: string;
  isNetworkError: boolean;
}

export function extractApiError(error: unknown): ParsedApiError {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<ApiErrorResponse>;
    if (!axiosErr.response) {
      if (axiosErr.code === 'ECONNABORTED') {
        return {
          code: 'REQUEST_TIMEOUT',
          message: 'The request timed out. Please try again.',
          isNetworkError: true,
        };
      }

      return {
        code: 'NETWORK_ERROR',
        message: 'Unable to reach the server. Please check your connection and try again.',
        isNetworkError: true,
      };
    }

    const { status, data } = axiosErr.response;
    return {
      status,
      code: data?.error?.code ?? 'REQUEST_FAILED',
      message: data?.message ?? 'An unexpected error occurred.',
      details: data?.error?.details,
      requiredPermission: data?.error?.requiredPermission,
      isNetworkError: false,
    };
  }

  return {
    code: 'UNKNOWN_ERROR',
    message: 'An unexpected error occurred.',
    isNetworkError: false,
  };
}
