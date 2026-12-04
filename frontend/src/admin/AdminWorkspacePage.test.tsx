import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext';
import { AdminWorkspacePage } from './AdminWorkspacePage';
import * as apiClientModule from '../api/apiClient';
import { ApiError } from '../api/apiClient';

describe('AdminWorkspacePage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  const renderAdminWorkspace = (open = true) => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    localStorage.setItem('auth_token', 'admin-jwt');
    localStorage.setItem(
      'auth_profile',
      JSON.stringify({
        id: 'staff-1',
        email: 'admin.dev@comedor.local',
        role: 'ADMIN',
        establishment: { id: 'est-1', name: 'Comedor Central', open },
      })
    );

    return render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin']}>
            <Routes>
              <Route path="/admin" element={<AdminWorkspacePage />} />
              <Route path="/staff/login" element={<div>Login Personal</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );
  };

  it('renders loading skeleton and then displays Porcelana sidebar shell with venue status and sections', async () => {
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue({
      id: 'staff-1',
      email: 'admin.dev@comedor.local',
      role: 'ADMIN',
      establishment: { id: 'est-1', name: 'Comedor Central', open: true },
    });

    renderAdminWorkspace(true);

    expect(screen.getByTestId('admin-loading-skeleton')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Comedor Central')).toBeInTheDocument();
    });

    expect(screen.getByText('Administrador')).toBeInTheDocument();
    expect(screen.getByText('Abierto')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /personal y roles/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /días y horarios/i })).toBeInTheDocument();
    expect(screen.getByText(/inventario/i)).toBeInTheDocument();
    expect(screen.getByText(/revisión de menú/i)).toBeInTheDocument();
    expect(screen.getByText(/reportes/i)).toBeInTheDocument();
  });

  it('switches cleanly between Personal y roles and Días y horarios via sidebar navigation', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue({
      id: 'staff-1',
      email: 'admin.dev@comedor.local',
      role: 'ADMIN',
      establishment: { id: 'est-1', name: 'Comedor Central', open: false },
    });

    renderAdminWorkspace(false);

    await waitFor(() => {
      expect(screen.getByText('Cerrado')).toBeInTheDocument();
    });

    const staffNav = screen.getByRole('button', { name: /personal y roles/i });
    const hoursNav = screen.getByRole('button', { name: /días y horarios/i });

    expect(staffNav).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { name: /personal del establecimiento/i })).toBeInTheDocument();

    await user.click(hoursNav);

    expect(hoursNav).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { name: /días y horarios de atención/i })).toBeInTheDocument();
  });

  it('updates live sidebar status badge when OperatingHoursSection saves a new schedule', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClientModule.apiClient, 'get').mockImplementation(async (path: string) => {
      if (path === '/admin/establishment/operating-hours') {
        return {
          establishmentId: 'est-1',
          establishmentName: 'Comedor Central',
          timezone: 'America/Argentina/Buenos_Aires',
          openNow: false,
          days: [
            { dayOfWeek: 'MONDAY', open: false, openTime: null, closeTime: null },
            { dayOfWeek: 'TUESDAY', open: false, openTime: null, closeTime: null },
            { dayOfWeek: 'WEDNESDAY', open: false, openTime: null, closeTime: null },
            { dayOfWeek: 'THURSDAY', open: false, openTime: null, closeTime: null },
            { dayOfWeek: 'FRIDAY', open: false, openTime: null, closeTime: null },
            { dayOfWeek: 'SATURDAY', open: false, openTime: null, closeTime: null },
            { dayOfWeek: 'SUNDAY', open: false, openTime: null, closeTime: null },
          ],
        };
      }
      return {
        id: 'staff-1',
        email: 'admin.dev@comedor.local',
        role: 'ADMIN',
        establishment: { id: 'est-1', name: 'Comedor Central', open: false },
      };
    });

    vi.spyOn(apiClientModule.apiClient, 'put').mockResolvedValue({
      establishmentId: 'est-1',
      establishmentName: 'Comedor Central',
      timezone: 'America/Argentina/Buenos_Aires',
      openNow: true,
      days: [
        { dayOfWeek: 'MONDAY', open: true, openTime: '08:00', closeTime: '18:00' },
        { dayOfWeek: 'TUESDAY', open: false, openTime: null, closeTime: null },
        { dayOfWeek: 'WEDNESDAY', open: false, openTime: null, closeTime: null },
        { dayOfWeek: 'THURSDAY', open: false, openTime: null, closeTime: null },
        { dayOfWeek: 'FRIDAY', open: false, openTime: null, closeTime: null },
        { dayOfWeek: 'SATURDAY', open: false, openTime: null, closeTime: null },
        { dayOfWeek: 'SUNDAY', open: false, openTime: null, closeTime: null },
      ],
    });

    renderAdminWorkspace(false);

    await waitFor(() => {
      expect(screen.getByText('Cerrado')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /días y horarios/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /guardar horarios/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('switch', { name: /estado de martes/i }));
    await user.click(screen.getByRole('button', { name: /guardar horarios/i }));

    const sidebar = screen.getByLabelText('Navegación de administración');
    await waitFor(() => {
      expect(within(sidebar).getByText('Abierto')).toBeInTheDocument();
    });
  });

  it('renders error recovery state and supports Cerrar sesión', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClientModule.apiClient, 'get')
      .mockRejectedValueOnce(
        new ApiError(500, {
          code: 'INTERNAL_ERROR',
          message: 'No pudimos cargar el panel de administración.',
          timestamp: '2026-12-03T10:00:00Z',
        })
      )
      .mockResolvedValueOnce({
        id: 'staff-1',
        email: 'admin.dev@comedor.local',
        role: 'ADMIN',
        establishment: { id: 'est-1', name: 'Comedor Central', open: true },
      });

    renderAdminWorkspace(true);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('No pudimos cargar el panel de administración.');
    });

    await user.click(screen.getByRole('button', { name: /reintentar/i }));

    await waitFor(() => {
      expect(screen.getByText('Comedor Central')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /cerrar sesión/i }));

    await waitFor(() => {
      expect(screen.getByText('Login Personal')).toBeInTheDocument();
    });
  });

  it('switches to Inventario tab and renders InventoryManagementSection', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClientModule.apiClient, 'get').mockImplementation(async (endpoint: string) => {
      if (endpoint.startsWith('/admin/ingredients')) {
        return [];
      }
      return {
        id: 'staff-1',
        email: 'admin.dev@comedor.local',
        role: 'ADMIN',
        establishment: { id: 'est-1', name: 'Comedor Central', open: true },
      };
    });

    renderAdminWorkspace(true);

    await waitFor(() => {
      expect(screen.getByText('Comedor Central')).toBeInTheDocument();
    });

    const inventoryNav = screen.getByRole('button', { name: /inventario/i });
    await user.click(inventoryNav);

    expect(inventoryNav).toHaveAttribute('aria-current', 'page');
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /inventario de ingredientes/i })).toBeInTheDocument();
    });
  });
});
