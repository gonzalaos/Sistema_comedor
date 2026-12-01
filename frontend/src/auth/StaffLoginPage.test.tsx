import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import { StaffLoginPage } from './StaffLoginPage';
import * as apiClientModule from '../api/apiClient';
import { ApiError } from '../api/apiClient';

describe('StaffLoginPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  const renderStaffLogin = () => {
    return render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/staff/login']}>
          <Routes>
            <Route path="/staff/login" element={<StaffLoginPage />} />
            <Route path="/login" element={<div>Portal Comensal</div>} />
            <Route path="/admin" element={<div>Panel Admin</div>} />
            <Route path="/kitchen" element={<div>Panel Cocina</div>} />
            <Route path="/counter" element={<div>Panel Mostrador</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );
  };

  it('validates email format and non-empty password without complexity rules', async () => {
    const user = userEvent.setup();
    renderStaffLogin();

    await user.type(screen.getByLabelText(/correo electrónico/i), 'invalid-email');
    await user.click(screen.getByRole('button', { name: /ingresar/i }));

    expect(screen.getByText('Ingresa un correo electrónico válido.')).toBeInTheDocument();
    expect(screen.getByText('La contraseña es obligatoria.')).toBeInTheDocument();
  });

  it('toggles password visibility via accessible type="button" control', async () => {
    const user = userEvent.setup();
    renderStaffLogin();

    const passwordInput = screen.getByLabelText(/^contraseña$/i) as HTMLInputElement;
    expect(passwordInput.type).toBe('password');

    const toggleBtn = screen.getByRole('button', { name: /mostrar contraseña/i });
    expect(toggleBtn).toHaveAttribute('type', 'button');

    await user.click(toggleBtn);
    expect(passwordInput.type).toBe('text');

    await user.click(screen.getByRole('button', { name: /ocultar contraseña/i }));
    expect(passwordInput.type).toBe('password');
  });

  it('shows uniform 401 banner without triggering expired-session notice', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClientModule.apiClient, 'post').mockRejectedValue(
      new ApiError(401, {
        code: 'INVALID_CREDENTIALS',
        message: 'Credenciales inválidas.',
        timestamp: '2026-12-01T17:00:00Z',
      })
    );

    renderStaffLogin();

    await user.type(screen.getByLabelText(/correo electrónico/i), 'admin.dev@comedor.local');
    await user.type(screen.getByLabelText(/^contraseña$/i), 'WrongPass');
    await user.click(screen.getByRole('button', { name: /ingresar/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Credenciales inválidas.');
    });
    expect(screen.queryByText(/tu sesión expiró/i)).not.toBeInTheDocument();
  });

  it('preserves entered email on 5xx or network error', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClientModule.apiClient, 'post').mockRejectedValue(
      new ApiError(500, {
        code: 'INTERNAL_ERROR',
        message: 'No pudimos completar la solicitud. Intenta nuevamente.',
        timestamp: '2026-12-01T17:00:00Z',
      })
    );

    renderStaffLogin();

    const emailInput = screen.getByLabelText(/correo electrónico/i) as HTMLInputElement;
    await user.type(emailInput, 'admin.dev@comedor.local');
    await user.type(screen.getByLabelText(/^contraseña$/i), 'DevPass2026');
    await user.click(screen.getByRole('button', { name: /ingresar/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('No pudimos completar la solicitud. Intenta nuevamente.');
    });
    expect(emailInput.value).toBe('admin.dev@comedor.local');
  });

  it('redirects ADMIN to /admin on successful login and renders link to Diner login', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClientModule.apiClient, 'post').mockResolvedValue({
      accessToken: 'staff-jwt',
      tokenType: 'Bearer',
      expiresAt: '2026-12-02T17:00:00Z',
      staff: {
        id: 'admin-1',
        email: 'admin.dev@comedor.local',
        role: 'ADMIN',
        establishment: { id: 'est-1', name: 'Comedor Central', open: true },
      },
    });

    renderStaffLogin();

    expect(screen.getByRole('link', { name: /portal de comensales/i })).toHaveAttribute('href', '/login');

    await user.type(screen.getByLabelText(/correo electrónico/i), 'admin.dev@comedor.local');
    await user.type(screen.getByLabelText(/^contraseña$/i), 'DevPass2026');
    await user.click(screen.getByRole('button', { name: /ingresar/i }));

    await waitFor(() => {
      expect(screen.getByText('Panel Admin')).toBeInTheDocument();
    });
  });
});
