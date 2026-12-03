import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { EstablishmentSelectPage } from './EstablishmentSelectPage';
import { AuthProvider } from '../auth/AuthContext';
import * as apiClientModule from '../api/apiClient';

vi.mock('../api/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof apiClientModule>();
  return {
    ...actual,
    apiClient: {
      ...actual.apiClient,
      get: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    },
  };
});

describe('EstablishmentSelectPage', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    localStorage.setItem('auth_token', 'valid-jwt');
    localStorage.setItem(
      'auth_profile',
      JSON.stringify({
        id: 'user-1',
        email: 'diner@mail.com',
        role: 'DINER',
        activeEstablishment: null,
        staleEstablishmentCleared: false,
      })
    );

    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });
  });

  const renderComponent = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/establishments']}>
            <Routes>
              <Route path="/establishments" element={<EstablishmentSelectPage />} />
              <Route path="/login" element={<div>Pantalla de Login</div>} />
              <Route path="/" element={<div>Home del Comedor</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );
  };

  it('renders table-row skeletons while loading, then renders a 2-column table with status badges', async () => {
    const mockGet = vi.mocked(apiClientModule.apiClient.get);
    let resolveFetch!: (value: unknown) => void;
    mockGet.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveFetch = resolve;
      }) as Promise<any>
    );

    renderComponent();

    expect(screen.getByRole('heading', { name: /Selecciona tu establecimiento/i })).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Establecimiento' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Estado' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Acción' })).not.toBeInTheDocument();
    expect(screen.getAllByTestId('table-skeleton-row').length).toBeGreaterThanOrEqual(3);

    resolveFetch([
      { id: 'est-1', name: 'Comedor Central', open: true },
      { id: 'est-2', name: 'Comedor Norte', open: false },
    ]);

    await waitFor(() => {
      expect(screen.getByText('Comedor Central')).toBeInTheDocument();
      expect(screen.getByText('Comedor Norte')).toBeInTheDocument();
    });

    expect(screen.getByText('Abierto')).toBeInTheDocument();
    expect(screen.getByText('Cerrado')).toBeInTheDocument();
  });

  it('displays subtle Actual badge next to the active establishment when switching', async () => {
    localStorage.setItem(
      'auth_profile',
      JSON.stringify({
        id: 'user-1',
        email: 'diner@mail.com',
        role: 'DINER',
        activeEstablishment: { id: 'est-1', name: 'Comedor Central', open: true },
        staleEstablishmentCleared: false,
      })
    );

    const mockGet = vi.mocked(apiClientModule.apiClient.get);
    mockGet.mockResolvedValueOnce([
      { id: 'est-1', name: 'Comedor Central', open: true },
      { id: 'est-2', name: 'Comedor Norte', open: false },
    ]);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Comedor Central')).toBeInTheDocument();
    });

    expect(screen.getByText('Actual')).toBeInTheDocument();
  });

  it('filters establishments in real time using accent and case-insensitive matching', async () => {
    const user = userEvent.setup();
    const mockGet = vi.mocked(apiClientModule.apiClient.get);
    mockGet.mockResolvedValueOnce([
      { id: 'est-1', name: 'Comedor Central', open: true },
      { id: 'est-2', name: 'Comedor Unión', open: true },
    ]);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Comedor Central')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/Buscar por nombre/i);
    await user.type(searchInput, '  union  ');

    expect(screen.getByText('Comedor Unión')).toBeInTheDocument();
    expect(screen.queryByText('Comedor Central')).not.toBeInTheDocument();
  });

  it('shows no-results empty state and clears search with button action', async () => {
    const user = userEvent.setup();
    const mockGet = vi.mocked(apiClientModule.apiClient.get);
    mockGet.mockResolvedValueOnce([
      { id: 'est-1', name: 'Comedor Central', open: true },
    ]);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Comedor Central')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/Buscar por nombre/i);
    await user.type(searchInput, 'no-match-query');

    expect(screen.getByText(/No encontramos ningún establecimiento/i)).toBeInTheDocument();

    const clearButtons = screen.getAllByRole('button', { name: /Limpiar búsqueda/i });
    await user.click(clearButtons[0]);

    expect(screen.getByText('Comedor Central')).toBeInTheDocument();
    expect(searchInput).toHaveValue('');
  });

  it('selects an establishment and navigates to /', async () => {
    const user = userEvent.setup();
    const mockGet = vi.mocked(apiClientModule.apiClient.get);
    const mockPut = vi.mocked(apiClientModule.apiClient.put);

    mockGet.mockResolvedValueOnce([
      { id: 'est-1', name: 'Comedor Central', open: true },
    ]);
    mockPut.mockResolvedValueOnce({
      id: 'est-1',
      name: 'Comedor Central',
      open: true,
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Comedor Central')).toBeInTheDocument();
    });

    const selectButton = screen.getByRole('button', { name: /Seleccionar Comedor Central/i });
    await user.click(selectButton);

    await waitFor(() => {
      expect(mockPut).toHaveBeenCalledWith('/diner/active-establishment', {
        establishmentId: 'est-1',
      });
    });

    await waitFor(() => {
      expect(screen.getByText('Home del Comedor')).toBeInTheDocument();
    });
  });

  it('displays error banner with retry button on query failure', async () => {
    const user = userEvent.setup();
    const mockGet = vi.mocked(apiClientModule.apiClient.get);
    mockGet.mockRejectedValueOnce(new Error('Network error'));

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText(/No pudimos cargar los establecimientos/i)).toBeInTheDocument();
    });

    mockGet.mockResolvedValueOnce([
      { id: 'est-1', name: 'Comedor Central', open: true },
    ]);

    const retryButton = screen.getByRole('button', { name: /Reintentar/i });
    await user.click(retryButton);

    await waitFor(() => {
      expect(screen.getByText('Comedor Central')).toBeInTheDocument();
    });
  });

  it('signs out from /establishments by clearing server active establishment first and navigating to /login', async () => {
    const user = userEvent.setup();
    const mockGet = vi.mocked(apiClientModule.apiClient.get);
    const mockDelete = vi.mocked(apiClientModule.apiClient.delete);

    mockGet.mockResolvedValueOnce([
      { id: 'est-1', name: 'Comedor Central', open: true },
    ]);
    mockDelete.mockResolvedValueOnce({});

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Comedor Central')).toBeInTheDocument();
    });

    const logoutButton = screen.getByRole('button', { name: /Cerrar sesión/i });
    await user.click(logoutButton);

    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith('/diner/active-establishment');
    });

    await waitFor(() => {
      expect(screen.getByText('Pantalla de Login')).toBeInTheDocument();
    });
    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(localStorage.getItem('auth_profile')).toBeNull();
  });

  it('keeps diner on /establishments with Spanish error alert when server clear fails during sign-out', async () => {
    const user = userEvent.setup();
    const mockGet = vi.mocked(apiClientModule.apiClient.get);
    const mockDelete = vi.mocked(apiClientModule.apiClient.delete);

    mockGet.mockResolvedValueOnce([
      { id: 'est-1', name: 'Comedor Central', open: true },
    ]);
    mockDelete.mockRejectedValueOnce(new Error('Server error'));

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Comedor Central')).toBeInTheDocument();
    });

    const logoutButton = screen.getByRole('button', { name: /Cerrar sesión/i });
    await user.click(logoutButton);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'No pudimos completar la solicitud. Intenta nuevamente.'
      );
    });
    expect(screen.queryByText('Pantalla de Login')).not.toBeInTheDocument();
    expect(localStorage.getItem('auth_token')).toBe('valid-jwt');
  });

  it('displays today schedule (24h, range, closed) and toggles weekly schedule without selecting venue', async () => {
    const user = userEvent.setup();
    const mockGet = vi.mocked(apiClientModule.apiClient.get);
    const mockPut = vi.mocked(apiClientModule.apiClient.put);

    mockGet.mockResolvedValueOnce([
      {
        id: 'est-1',
        name: 'Comedor Central',
        open: true,
        todayHours: { dayOfWeek: 'THURSDAY', open: true, openTime: '00:00', closeTime: '23:59' },
        operatingHours: [
          { dayOfWeek: 'MONDAY', open: true, openTime: '00:00', closeTime: '23:59' },
          { dayOfWeek: 'TUESDAY', open: true, openTime: '00:00', closeTime: '23:59' },
          { dayOfWeek: 'WEDNESDAY', open: true, openTime: '00:00', closeTime: '23:59' },
          { dayOfWeek: 'THURSDAY', open: true, openTime: '00:00', closeTime: '23:59' },
          { dayOfWeek: 'FRIDAY', open: true, openTime: '00:00', closeTime: '23:59' },
          { dayOfWeek: 'SATURDAY', open: false, openTime: null, closeTime: null },
          { dayOfWeek: 'SUNDAY', open: false, openTime: null, closeTime: null },
        ],
      },
      {
        id: 'est-2',
        name: 'Comedor Facultad',
        open: true,
        todayHours: { dayOfWeek: 'THURSDAY', open: true, openTime: '08:00', closeTime: '16:00' },
        operatingHours: [
          { dayOfWeek: 'THURSDAY', open: true, openTime: '08:00', closeTime: '16:00' },
        ],
      },
      {
        id: 'est-3',
        name: 'Comedor Norte',
        open: false,
        todayHours: { dayOfWeek: 'THURSDAY', open: false, openTime: null, closeTime: null },
        operatingHours: [
          { dayOfWeek: 'THURSDAY', open: false, openTime: null, closeTime: null },
        ],
      },
    ]);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Comedor Central')).toBeInTheDocument();
    });

    const today24h = screen.getByText('Hoy: Abierto 24 hs');
    const todayRange = screen.getByText('Hoy: 08:00–16:00');
    const todayClosed = screen.getByText('Hoy: Cerrado');

    expect(today24h.className).toContain('font-mono');
    expect(today24h.className).toContain('tabular-nums');
    expect(todayRange).toBeInTheDocument();
    expect(todayClosed).toBeInTheDocument();

    const expandButton = screen.getByRole('button', { name: /Ver horarios de Comedor Central/i });
    expect(expandButton).toHaveAttribute('aria-expanded', 'false');

    await user.click(expandButton);

    expect(expandButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Lunes')).toBeInTheDocument();
    expect(screen.getByText('Sábado')).toBeInTheDocument();
    expect(mockPut).not.toHaveBeenCalled();
    expect(screen.queryByText('Home del Comedor')).not.toBeInTheDocument();
  });

  it('refetches establishments when window regains focus', async () => {
    const mockGet = vi.mocked(apiClientModule.apiClient.get);
    let estCallCount = 0;
    mockGet.mockImplementation(async (path: string) => {
      if (path === '/diner/me') {
        return {
          id: 'user-1',
          email: 'diner@mail.com',
          role: 'DINER',
          activeEstablishment: null,
          staleEstablishmentCleared: false,
        };
      }
      estCallCount += 1;
      if (estCallCount === 1) {
        return [
          {
            id: 'est-1',
            name: 'Comedor Central',
            open: true,
            todayHours: { dayOfWeek: 'THURSDAY', open: true, openTime: '08:00', closeTime: '16:00' },
            operatingHours: [],
          },
        ];
      }
      return [
        {
          id: 'est-1',
          name: 'Comedor Central',
          open: false,
          todayHours: { dayOfWeek: 'THURSDAY', open: false, openTime: null, closeTime: null },
          operatingHours: [],
        },
      ];
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Abierto')).toBeInTheDocument();
    });

    window.dispatchEvent(new Event('focus'));

    await waitFor(() => {
      expect(screen.getByText('Cerrado')).toBeInTheDocument();
    });
    expect(estCallCount).toBe(2);
  });
});
