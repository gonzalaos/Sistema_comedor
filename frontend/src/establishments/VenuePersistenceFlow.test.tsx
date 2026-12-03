import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../auth/AuthContext';
import { EstablishmentSelectPage } from './EstablishmentSelectPage';
import { DinerHomePage } from './DinerHomePage';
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

describe('VenuePersistenceFlow', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
  });

  it('switches establishment from Comedor Central to Comedor Norte and reflects in active view', async () => {
    const user = userEvent.setup();
    const mockPut = vi.mocked(apiClientModule.apiClient.put);
    const mockGet = vi.mocked(apiClientModule.apiClient.get);

    mockGet.mockImplementation(async (path: string) => {
      if (path === '/diner/me') {
        return {
          id: 'user-1',
          email: 'diner@mail.com',
          role: 'DINER',
          activeEstablishment: { id: 'est-1', name: 'Comedor Central', open: true },
          staleEstablishmentCleared: false,
        };
      }
      return [
        { id: 'est-1', name: 'Comedor Central', open: true },
        { id: 'est-2', name: 'Comedor Norte', open: false },
      ];
    });

    mockPut.mockResolvedValueOnce({
      id: 'est-2',
      name: 'Comedor Norte',
      open: false,
    });

    localStorage.setItem('auth_token', 'valid-jwt');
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

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<DinerHomePage />} />
              <Route path="/establishments" element={<EstablishmentSelectPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { name: 'Comedor Central' })).toBeInTheDocument();

    const changeButton = screen.getByRole('button', { name: /Cambiar establecimiento/i });
    await user.click(changeButton);

    await waitFor(() => {
      expect(screen.getByText('Comedor Norte')).toBeInTheDocument();
    });
    expect(screen.getByText('Actual')).toBeInTheDocument();

    const selectNorteButton = screen.getByRole('button', { name: /Seleccionar Comedor Norte/i });
    await user.click(selectNorteButton);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Comedor Norte' })).toBeInTheDocument();
    });
    expect(screen.getByText('Cerrado')).toBeInTheDocument();
  });

  it('displays staleNotice banner when redirected because previously selected venue was deactivated and clears it on dismiss', async () => {
    const user = userEvent.setup();
    const mockGet = vi.mocked(apiClientModule.apiClient.get);
    mockGet.mockResolvedValueOnce([
      { id: 'est-1', name: 'Comedor Central', open: true },
    ]);

    localStorage.setItem('auth_token', 'valid-jwt');
    localStorage.setItem(
      'auth_profile',
      JSON.stringify({
        id: 'user-1',
        email: 'diner@mail.com',
        role: 'DINER',
        activeEstablishment: null,
        staleEstablishmentCleared: true,
      })
    );

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/establishments']}>
            <Routes>
              <Route path="/establishments" element={<EstablishmentSelectPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('El establecimiento seleccionado ya no está disponible.')).toBeInTheDocument();
    });

    const closeNoticeButton = screen.getByRole('button', { name: /Cerrar aviso/i });
    await user.click(closeNoticeButton);

    expect(screen.queryByText('El establecimiento seleccionado ya no está disponible.')).not.toBeInTheDocument();
  });

  it('rehydrates active establishment from local storage on reload', () => {
    localStorage.setItem('auth_token', 'valid-jwt');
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

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<DinerHomePage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { name: 'Comedor Central' })).toBeInTheDocument();
  });

  it('clears server active establishment when switching to /establishments and signing out', async () => {
    const user = userEvent.setup();
    const mockGet = vi.mocked(apiClientModule.apiClient.get);
    const mockDelete = vi.mocked(apiClientModule.apiClient.delete);

    mockGet.mockImplementation(async (path: string) => {
      if (path === '/diner/me') {
        return {
          id: 'user-1',
          email: 'diner@mail.com',
          role: 'DINER',
          activeEstablishment: { id: 'est-1', name: 'Comedor Central', open: true },
          staleEstablishmentCleared: false,
        };
      }
      return [
        { id: 'est-1', name: 'Comedor Central', open: true },
        { id: 'est-2', name: 'Comedor Norte', open: false },
      ];
    });
    mockDelete.mockResolvedValueOnce({});

    localStorage.setItem('auth_token', 'valid-jwt');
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

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<DinerHomePage />} />
              <Route path="/establishments" element={<EstablishmentSelectPage />} />
              <Route path="/login" element={<div>Login View</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    await user.click(screen.getByRole('button', { name: /Cambiar establecimiento/i }));

    await waitFor(() => {
      expect(screen.getByRole('table')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Cerrar sesión/i }));

    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith('/diner/active-establishment');
      expect(screen.getByText('Login View')).toBeInTheDocument();
    });
    expect(localStorage.getItem('auth_token')).toBeNull();
  });
});
