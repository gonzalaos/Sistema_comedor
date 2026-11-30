import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RegisterPage } from './RegisterPage';
import { AuthProvider } from './AuthContext';
import * as apiClientModule from '../api/apiClient';

vi.mock('../api/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof apiClientModule>();
  return {
    ...actual,
    apiClient: {
      ...actual.apiClient,
      post: vi.fn(),
    },
  };
});

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  const renderComponent = () => {
    return render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/register']}>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/establishments" element={<div>Página de Establecimientos</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );
  };

  it('renders registration form elements and editorial split layout', () => {
    renderComponent();
    expect(screen.getByRole('heading', { name: /Crear cuenta/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Correo electrónico/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Contraseña/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Confirmar contraseña/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Crear cuenta/i })).toBeInTheDocument();
  });

  it('toggles password visibility with accessible button', async () => {
    const user = userEvent.setup();
    renderComponent();

    const passwordInput = screen.getByLabelText(/^Contraseña/i);
    const toggleButton = screen.getByRole('button', { name: /Mostrar contraseña/i });

    expect(passwordInput).toHaveAttribute('type', 'password');
    await user.click(toggleButton);
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: /Ocultar contraseña/i })).toBeInTheDocument();
  });

  it('validates client-side and prevents submit when fields are empty', async () => {
    const user = userEvent.setup();
    renderComponent();

    const submitButton = screen.getByRole('button', { name: /Crear cuenta/i });
    await user.click(submitButton);

    expect(screen.getByText('El correo electrónico es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('La contraseña es obligatoria.')).toBeInTheDocument();
    expect(screen.getByText('Confirma tu contraseña.')).toBeInTheDocument();
    expect(apiClientModule.apiClient.post).not.toHaveBeenCalled();
  });

  it('validates client-side for invalid email syntax and password criteria', async () => {
    const user = userEvent.setup();
    renderComponent();

    await user.type(screen.getByLabelText(/Correo electrónico/i), 'invalid-email');
    await user.type(screen.getByLabelText(/^Contraseña/i), 'weak');
    await user.type(screen.getByLabelText(/Confirmar contraseña/i), 'diff');

    const submitButton = screen.getByRole('button', { name: /Crear cuenta/i });
    await user.click(submitButton);

    expect(screen.getByText('Ingresa un correo electrónico válido.')).toBeInTheDocument();
    expect(screen.getByText('La contraseña debe tener al menos 8 caracteres, una letra y un número.')).toBeInTheDocument();
    expect(screen.getByText('Las contraseñas no coinciden.')).toBeInTheDocument();
    expect(apiClientModule.apiClient.post).not.toHaveBeenCalled();
  });

  it('submits form successfully and navigates to /establishments', async () => {
    const user = userEvent.setup();
    const mockPost = vi.mocked(apiClientModule.apiClient.post);
    mockPost.mockResolvedValueOnce({
      accessToken: 'valid-jwt-token',
      tokenType: 'Bearer',
      expiresAt: '2026-11-30T18:30:00Z',
      diner: {
        id: '123',
        email: 'maria.lopez@mail.com',
        role: 'DINER',
        activeEstablishment: null,
        staleEstablishmentCleared: false,
      },
    });

    renderComponent();

    await user.type(screen.getByLabelText(/Correo electrónico/i), 'maria.lopez@mail.com');
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Comida2026');
    await user.type(screen.getByLabelText(/Confirmar contraseña/i), 'Comida2026');

    await user.click(screen.getByRole('button', { name: /Crear cuenta/i }));

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/diner/auth/register', {
        email: 'maria.lopez@mail.com',
        password: 'Comida2026',
        confirmPassword: 'Comida2026',
      });
    });

    await waitFor(() => {
      expect(screen.getByText('Página de Establecimientos')).toBeInTheDocument();
    });
  });

  it('displays 409 Conflict duplicate email banner', async () => {
    const user = userEvent.setup();
    const mockPost = vi.mocked(apiClientModule.apiClient.post);
    mockPost.mockRejectedValueOnce({
      code: 'EMAIL_ALREADY_EXISTS',
      message: 'Este correo electrónico ya está registrado.',
    });

    renderComponent();

    await user.type(screen.getByLabelText(/Correo electrónico/i), 'maria.lopez@mail.com');
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Comida2026');
    await user.type(screen.getByLabelText(/Confirmar contraseña/i), 'Comida2026');

    await user.click(screen.getByRole('button', { name: /Crear cuenta/i }));

    await waitFor(() => {
      expect(screen.getByText('Este correo electrónico ya está registrado.')).toBeInTheDocument();
    });
  });

  it('displays network/5xx error message while preserving entered email', async () => {
    const user = userEvent.setup();
    const mockPost = vi.mocked(apiClientModule.apiClient.post);
    mockPost.mockRejectedValueOnce(new Error('Network failure'));

    renderComponent();

    const emailInput = screen.getByLabelText(/Correo electrónico/i);
    await user.type(emailInput, 'maria.lopez@mail.com');
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Comida2026');
    await user.type(screen.getByLabelText(/Confirmar contraseña/i), 'Comida2026');

    await user.click(screen.getByRole('button', { name: /Crear cuenta/i }));

    await waitFor(() => {
      expect(screen.getByText('No pudimos completar la solicitud. Intenta nuevamente.')).toBeInTheDocument();
    });
    expect(emailInput).toHaveValue('maria.lopez@mail.com');
  });
});
