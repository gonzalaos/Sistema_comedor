import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext';
import { StaffLandingShell } from './StaffLandingShell';
import * as apiClientModule from '../api/apiClient';
import { ApiError } from '../api/apiClient';
import { StaffRole } from '../api/types';

describe('StaffLandingShell', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  const renderShell = (role: StaffRole, contextEndpoint: string, initialPath: string) => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    localStorage.setItem('auth_token', 'staff-jwt');
    localStorage.setItem(
      'auth_profile',
      JSON.stringify({
        id: 'staff-1',
        email: `${role.toLowerCase()}.dev@comedor.local`,
        role,
        establishment: { id: 'est-1', name: 'Comedor Central', open: true },
      })
    );

    return render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            <Routes>
              <Route
                path={initialPath}
                element={<StaffLandingShell role={role} contextEndpoint={contextEndpoint} />}
              />
              <Route path="/staff/login" element={<div>Login Personal</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );
  };

  it('renders loading skeleton while fetching context and then displays ADMIN shell', async () => {
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue({
      id: 'staff-1',
      email: 'admin.dev@comedor.local',
      role: 'ADMIN',
      establishment: { id: 'est-1', name: 'Comedor Central', open: true },
    });

    renderShell('ADMIN', '/admin/context', '/admin');

    expect(screen.getByTestId('staff-loading-skeleton')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Administrador')).toBeInTheDocument();
    });

    expect(screen.getByText('admin.dev@comedor.local')).toBeInTheDocument();
    expect(screen.getByText('Comedor Central')).toBeInTheDocument();
    expect(screen.getByText('Abierto')).toBeInTheDocument();
    expect(screen.getByText(/panel de administración/i)).toBeInTheDocument();
  });

  it('shows error banner with Reintentar button on 5xx failure', async () => {
    const user = userEvent.setup();
    const getSpy = vi
      .spyOn(apiClientModule.apiClient, 'get')
      .mockRejectedValueOnce(
        new ApiError(500, {
          code: 'INTERNAL_ERROR',
          message: 'No pudimos completar la solicitud. Intenta nuevamente.',
          timestamp: '2026-12-01T17:00:00Z',
        })
      )
      .mockResolvedValueOnce({
        id: 'staff-1',
        email: 'admin.dev@comedor.local',
        role: 'ADMIN',
        establishment: { id: 'est-1', name: 'Comedor Central', open: true },
      });

    renderShell('ADMIN', '/admin/context', '/admin');

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('No pudimos completar la solicitud. Intenta nuevamente.');
    });

    await user.click(screen.getByRole('button', { name: /reintentar/i }));

    await waitFor(() => {
      expect(screen.getByText('Administrador')).toBeInTheDocument();
    });
    expect(getSpy).toHaveBeenCalledTimes(2);
  });

  it('signs out and redirects to /staff/login', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue({
      id: 'staff-1',
      email: 'admin.dev@comedor.local',
      role: 'ADMIN',
      establishment: { id: 'est-1', name: 'Comedor Central', open: true },
    });

    renderShell('ADMIN', '/admin/context', '/admin');

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /cerrar sesión/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /cerrar sesión/i }));

    await waitFor(() => {
      expect(screen.getByText('Login Personal')).toBeInTheDocument();
    });
    expect(localStorage.getItem('auth_token')).toBeNull();
  });

  it('renders CHEF landing shell with Chef role label and kitchen placeholder', async () => {
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue({
      id: 'staff-2',
      email: 'chef.dev@comedor.local',
      role: 'CHEF',
      establishment: { id: 'est-1', name: 'Comedor Central', open: true },
    });

    renderShell('CHEF', '/kitchen/context', '/kitchen');

    await waitFor(() => {
      expect(screen.getByText('Chef')).toBeInTheDocument();
    });

    expect(screen.getByText('chef.dev@comedor.local')).toBeInTheDocument();
    expect(screen.getByText(/panel de cocina/i)).toBeInTheDocument();
  });

  it('renders COUNTER_MANAGER landing shell with Encargado de mostrador role label and counter placeholder', async () => {
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue({
      id: 'staff-3',
      email: 'counter.dev@comedor.local',
      role: 'COUNTER_MANAGER',
      establishment: { id: 'est-1', name: 'Comedor Central', open: true },
    });

    renderShell('COUNTER_MANAGER', '/counter/context', '/counter');

    await waitFor(() => {
      expect(screen.getByText('Encargado de mostrador')).toBeInTheDocument();
    });

    expect(screen.getByText('counter.dev@comedor.local')).toBeInTheDocument();
    expect(screen.getByText(/panel de mostrador/i)).toBeInTheDocument();
  });
});
