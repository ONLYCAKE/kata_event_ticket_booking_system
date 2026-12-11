import { describe, expect, it } from 'vitest';
import { extractApiError } from '../src/services/api-client';

describe('API Client Error Extraction', () => {
  it('handles request timeouts (ECONNABORTED) with a clear user-facing message', () => {
    const parsed = extractApiError({
      isAxiosError: true,
      code: 'ECONNABORTED',
      message: 'timeout of 15000ms exceeded',
    });

    expect(parsed.code).toBe('REQUEST_TIMEOUT');
    expect(parsed.isNetworkError).toBe(true);
    expect(parsed.message).toMatch(/timed out/i);
  });

  it('handles network failures cleanly', () => {
    const parsed = extractApiError({
      isAxiosError: true,
      message: 'Network Error',
    });

    expect(parsed.code).toBe('NETWORK_ERROR');
    expect(parsed.isNetworkError).toBe(true);
  });
});
