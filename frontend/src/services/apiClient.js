import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const MUTATING_METHODS = new Set(['post', 'put', 'patch', 'delete']);

export class ApiError extends Error {
  constructor({ statusCode = 500, code = 'API_ERROR', message = 'Request failed.', details = [] }) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function normalizeApiError(err) {
  if (err instanceof ApiError) {
    return err;
  }

  const response = err?.response;
  const payload = response?.data?.error;

  if (payload) {
    return new ApiError({
      statusCode: response.status,
      code: payload.code || 'API_ERROR',
      message: payload.message || 'Request failed.',
      details: Array.isArray(payload.details) ? payload.details : [],
    });
  }

  return new ApiError({
    statusCode: response?.status || 0,
    code: err?.code === 'ECONNABORTED' ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR',
    message: err?.message || 'Unable to reach StyleVault API.',
    details: [],
  });
}

function readCookie(name) {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

export function createApiClient(baseURL = API_BASE_URL) {
  const client = axios.create({
    baseURL,
    withCredentials: true,
    timeout: 15000,
    headers: {
      Accept: 'application/json',
    },
  });

  let refreshPromise = null;
  let authFailureHandler = null;

  client.setOnAuthFailure = (handler) => {
    authFailureHandler = typeof handler === 'function' ? handler : null;
  };

  client.interceptors.request.use((config) => {
    const method = (config.method || 'get').toLowerCase();
    if (MUTATING_METHODS.has(method)) {
      const csrfToken = readCookie('csrf_token');
      if (csrfToken && !config.headers['X-CSRF-Token']) {
        config.headers['X-CSRF-Token'] = csrfToken;
      }
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error?.config;
      const status = error?.response?.status;
      const url = originalRequest?.url || '';

      const isAuthEndpoint =
        url.includes('/auth/login') ||
        url.includes('/auth/register') ||
        url.includes('/auth/refresh') ||
        url.includes('/auth/logout') ||
        url.includes('/auth/me');

      if (status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
        originalRequest._retry = true;
        try {
          if (!refreshPromise) {
            refreshPromise = client.post('/auth/refresh').finally(() => {
              refreshPromise = null;
            });
          }
          await refreshPromise;
          return client(originalRequest);
        } catch (refreshError) {
          authFailureHandler?.();
          return Promise.reject(normalizeApiError(refreshError));
        }
      }

      return Promise.reject(normalizeApiError(error));
    }
  );

  return client;
}

export const apiClient = createApiClient();
