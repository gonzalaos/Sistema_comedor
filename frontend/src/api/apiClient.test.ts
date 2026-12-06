import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiClient, resolveMediaUrl, setUnauthorizedHandler, setForbiddenHandler } from './apiClient';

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

  it('sends PATCH requests with serialized JSON body and Authorization header', async () => {
    localStorage.setItem('auth_token', 'admin-jwt');
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id: 'staff-1', role: 'CHEF' }),
    });
    global.fetch = mockFetch;

    await apiClient.patch('/admin/staff/staff-1/role', { role: 'CHEF' });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [calledUrl, calledOptions] = mockFetch.mock.calls[0];
    expect(calledUrl).toBe('/api/v1/admin/staff/staff-1/role');
    expect(calledOptions.method).toBe('PATCH');
    expect(calledOptions.body).toBe(JSON.stringify({ role: 'CHEF' }));
    expect(calledOptions.headers.get('Authorization')).toBe('Bearer admin-jwt');
  });

  it('invokes forbiddenHandler on 403 response from protected endpoints and skips public auth endpoints', async () => {
    const onForbidden = vi.fn();
    setForbiddenHandler(onForbidden);

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({
        code: 'FORBIDDEN',
        message: 'No tienes permisos para acceder a este recurso.',
      }),
    });

    await expect(apiClient.get('/admin/staff')).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });
    expect(onForbidden).toHaveBeenCalledTimes(1);

    await expect(apiClient.post('/staff/auth/login', { email: 'a@b.com', password: '123' })).rejects.toMatchObject({
      status: 403,
    });
    expect(onForbidden).toHaveBeenCalledTimes(1);
    setForbiddenHandler(null);
  });

  it('sends FormData directly on PUT without JSON.stringify or manual Content-Type', async () => {
    localStorage.setItem('auth_token', 'chef-jwt');
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id: 'dish-1', photoUrl: '/api/v1/media/dishes/img-1' }),
    });
    global.fetch = mockFetch;

    const formData = new FormData();
    formData.append('file', new Blob(['fake-image'], { type: 'image/jpeg' }), 'dish.jpg');

    await apiClient.put('/kitchen/dishes/dish-1/photo', formData);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [calledUrl, calledOptions] = mockFetch.mock.calls[0];
    expect(calledUrl).toBe('/api/v1/kitchen/dishes/dish-1/photo');
    expect(calledOptions.method).toBe('PUT');
    expect(calledOptions.body).toBe(formData);
    expect(calledOptions.headers.has('Content-Type')).toBe(false);
    expect(calledOptions.headers.get('Authorization')).toBe('Bearer chef-jwt');
  });

  it('resolves relative media paths cleanly with resolveMediaUrl', () => {
    expect(resolveMediaUrl(null)).toBeNull();
    expect(resolveMediaUrl(undefined)).toBeNull();
    expect(resolveMediaUrl('')).toBeNull();
    expect(resolveMediaUrl('https://cdn.example.com/photo.jpg')).toBe('https://cdn.example.com/photo.jpg');
    expect(resolveMediaUrl('/api/v1/media/dishes/123')).toBe('/api/v1/media/dishes/123');
    expect(resolveMediaUrl('/api/v1/media/dishes/123', 'https://api.comedor.com/')).toBe(
      'https://api.comedor.com/api/v1/media/dishes/123'
    );
  });
});
