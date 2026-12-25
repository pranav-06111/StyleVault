import { describe, expect, it } from 'vitest';
import { ApiError, createApiClient, normalizeApiError } from '../src/services/apiClient.js';

describe('API Client Configuration & Error Normalization', () => {
  it('configures credentialed requests and timeout', () => {
    const client = createApiClient('http://localhost:5000/api/v1');
    expect(client.defaults.baseURL).toBe('http://localhost:5000/api/v1');
    expect(client.defaults.withCredentials).toBe(true);
    expect(client.defaults.timeout).toBe(15000);
  });

  it('normalizes standardized backend error payloads into ApiError', () => {
    const err = normalizeApiError({
      response: {
        status: 400,
        data: {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid input provided.',
            details: [{ field: 'body.email', message: 'Invalid email' }],
          },
        },
      },
    });

    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.details).toHaveLength(1);
  });

  it('supports relative same-origin /api/v1 baseURL for Vercel proxy without localhost', () => {
    const client = createApiClient('/api/v1');
    expect(client.defaults.baseURL).toBe('/api/v1');
    expect(client.defaults.withCredentials).toBe(true);
    expect(client.getUri({ url: '/auth/me' })).toBe('/api/v1/auth/me');
  });

  it('normalizes network and timeout errors safely', () => {
    const timeoutErr = normalizeApiError({ code: 'ECONNABORTED', message: 'timeout' });
    expect(timeoutErr.code).toBe('REQUEST_TIMEOUT');
    expect(timeoutErr.statusCode).toBe(0);
  });
});
