import { ApiErrorPayload } from './types';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors?: Record<string, string>;
  readonly timestamp: string;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = payload.code;
    this.fieldErrors = payload.fieldErrors;
    this.timestamp = payload.timestamp;
  }
}

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;
type ForbiddenHandler = () => void;
let forbiddenHandler: ForbiddenHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

export function setForbiddenHandler(handler: ForbiddenHandler | null): void {
  forbiddenHandler = handler;
}

const rawApiOrigin = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
const BASE_URL = rawApiOrigin ? `${rawApiOrigin}/api/v1` : '/api/v1';
const PUBLIC_AUTH_ENDPOINTS = new Set([
  '/diner/auth/login',
  '/diner/auth/register',
  '/staff/auth/login',
]);

function isPublicAuthEndpoint(endpoint: string): boolean {
  const normalized = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return PUBLIC_AUTH_ENDPOINTS.has(normalized.split('?')[0]);
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const isPublicAuth = isPublicAuthEndpoint(endpoint);
  const token = localStorage.getItem('auth_token');
  const headers = new Headers(options.headers);

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token && !isPublicAuth) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = endpoint.startsWith('/') ? `${BASE_URL}${endpoint}` : `${BASE_URL}/${endpoint}`;

  let response: Response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch (error) {
    throw new ApiError(0, {
      code: 'NETWORK_ERROR',
      message: 'No pudimos conectar con el servidor. Revisa tu conexión a internet.',
      timestamp: new Date().toISOString(),
    });
  }

  if (!response.ok) {
    if (response.status === 401 && unauthorizedHandler && !isPublicAuth) {
      unauthorizedHandler();
    } else if (
      response.status === 403 &&
      forbiddenHandler &&
      !isPublicAuth &&
      !endpoint.startsWith('/staff/me')
    ) {
      forbiddenHandler();
    }

    let errorPayload: ApiErrorPayload;
    try {
      errorPayload = await response.json();
    } catch {
      errorPayload = {
        code: response.status === 401 ? 'UNAUTHORIZED' : 'INTERNAL_ERROR',
        message: 'No pudimos completar la solicitud. Intenta nuevamente.',
        timestamp: new Date().toISOString(),
      };
    }

    throw new ApiError(response.status, errorPayload);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}

export const apiClient = {
  get: <T>(endpoint: string, options?: RequestInit) =>
    request<T>(endpoint, { ...options, method: 'GET' }),
  post: <T>(endpoint: string, body?: unknown, options?: RequestInit) =>
    request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    }),
  put: <T>(endpoint: string, body?: unknown, options?: RequestInit) =>
    request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    }),
  patch: <T>(endpoint: string, body?: unknown, options?: RequestInit) =>
    request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    }),
  delete: <T>(endpoint: string, options?: RequestInit) =>
    request<T>(endpoint, { ...options, method: 'DELETE' }),
};
