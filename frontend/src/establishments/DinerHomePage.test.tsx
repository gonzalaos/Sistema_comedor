import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { DinerHomePage } from './DinerHomePage';
import { AuthProvider } from '../auth/AuthContext';

describe('DinerHomePage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  const renderComponent = (activeVenue = { id: 'est-1', name: 'Comedor Central', open: true }) => {
    localStorage.setItem('auth_token', 'valid-jwt');
    localStorage.setItem(
      'auth_profile',
      JSON.stringify({
        id: 'user-1',
        email: 'diner@mail.com',
        role: 'DINER',
        activeEstablishment: activeVenue,
        staleEstablishmentCleared: false,
      })
    );

    return render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/']}>
          <Routes>
            <Route path="/" element={<DinerHomePage />} />
            <Route path="/establishments" element={<div>Página de Establecimientos</div>} />
            <Route path="/login" element={<div>Página de Login</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );
  };

  it('renders active venue header with open badge and catalog placeholder', () => {
    renderComponent({ id: 'est-1', name: 'Comedor Central', open: true });

    expect(screen.getByRole('heading', { name: 'Comedor Central' })).toBeInTheDocument();
    expect(screen.getByText('Abierto')).toBeInTheDocument();
    expect(screen.getByText('Catálogo disponible próximamente')).toBeInTheDocument();
    expect(screen.queryByText(/Actualmente este establecimiento se encuentra cerrado/i)).not.toBeInTheDocument();
  });

  it('renders closed venue notice when open is false', () => {
    renderComponent({ id: 'est-2', name: 'Comedor Norte', open: false });

    expect(screen.getByRole('heading', { name: 'Comedor Norte' })).toBeInTheDocument();
    expect(screen.getByText('Cerrado')).toBeInTheDocument();
    expect(screen.getByText(/Actualmente este establecimiento se encuentra cerrado/i)).toBeInTheDocument();
  });

  it('navigates to /establishments when clicking Cambiar establecimiento', async () => {
    const user = userEvent.setup();
    renderComponent();

    const changeButton = screen.getByRole('button', { name: /Cambiar establecimiento/i });
    await user.click(changeButton);

    expect(screen.getByText('Página de Establecimientos')).toBeInTheDocument();
  });

  it('clears session and navigates to /login when clicking Cerrar sesión', async () => {
    const user = userEvent.setup();
    renderComponent();

    const logoutButton = screen.getByRole('button', { name: /Cerrar sesión/i });
    await user.click(logoutButton);

    expect(screen.getByText('Página de Login')).toBeInTheDocument();
    expect(localStorage.getItem('auth_token')).toBeNull();
  });

  it('refreshes active establishment open status on mount from GET /diner/me without rendering schedule tables', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        id: 'user-1',
        email: 'diner@mail.com',
        role: 'DINER',
        activeEstablishment: {
          id: 'est-1',
          name: 'Comedor Central',
          open: false,
          todayHours: { dayOfWeek: 'THURSDAY', open: false, openTime: null, closeTime: null },
          operatingHours: [],
        },
        staleEstablishmentCleared: false,
      }),
    });

    renderComponent({ id: 'est-1', name: 'Comedor Central', open: true });

    await waitFor(() => {
      expect(screen.getByText('Cerrado')).toBeInTheDocument();
    });

    expect(screen.getByText(/Actualmente este establecimiento se encuentra cerrado/i)).toBeInTheDocument();
    expect(screen.queryByText(/Ver horarios/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Hoy:/i)).not.toBeInTheDocument();
  });
});
