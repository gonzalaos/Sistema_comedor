import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiClient, setUnauthorizedHandler } from './apiClient';

describe('apiClient', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('attaches Authorization header when token is in localStorage', async () => {
    localStorage.setItem('auth_token', 'test-token');
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    });
    global.fetch = mockFetch;

    await apiClient.get('/test');

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [calledUrl, calledOptions] = mockFetch.mock.calls[0];
    expect(calledUrl).toBe('/api/v1/test');
    expect(calledOptions.headers.get('Authorization')).toBe('Bearer test-token');
  });

  it('parses structured Spanish ApiErrorPayload on 4xx responses', async () => {
    const errorPayload = {
      code: 'VALIDATION_ERROR',
      message: 'Por favor revisa los datos ingresados.',
      fieldErrors: { email: 'Ingresa un correo electrónico válido.' },
      timestamp: '2026-11-29T18:30:00Z',
    };
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => errorPayload,
    });

    await expect(apiClient.post('/test', {})).rejects.toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Por favor revisa los datos ingresados.',
      fieldErrors: { email: 'Ingresa un correo electrónico válido.' },
    });
  });

  it('invokes unauthorized handler on 401 response from protected endpoints', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ code: 'UNAUTHORIZED', message: 'Sesión expirada.' }),
    });

    await expect(apiClient.get('/test')).rejects.toThrow();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('does not invoke unauthorized handler on 401 response from public auth endpoints', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({
        code: 'INVALID_CREDENTIALS',
        message: 'Credenciales inválidas.',
        timestamp: '2026-11-30T18:30:00Z',
      }),
    });

    await expect(
      apiClient.post('/diner/auth/login', {
        email: 'chef.dev@comedor.local',
        password: 'DevPass2026',
      })
    ).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'Credenciales inválidas.',
    });

    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('does not trigger unauthorizedHandler on public staff login 401', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({
        code: 'UNAUTHORIZED',
        message: 'Credenciales inválidas.',
        timestamp: '2026-12-01T17:00:00Z',
      }),
    });

    await expect(
      apiClient.post('/staff/auth/login', {
        email: 'diner@mail.com',
        password: 'Password123',
      })
    ).rejects.toMatchObject({
      status: 401,
      message: 'Credenciales inválidas.',
    });

    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('falls back to default Spanish error on network/parse failure', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Network failure'));

    await expect(apiClient.get('/test')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      message: 'No pudimos conectar con el servidor. Revisa tu conexión a internet.',
    });
  });
});
