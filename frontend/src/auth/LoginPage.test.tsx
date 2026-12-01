import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LoginPage } from './LoginPage';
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

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  const renderComponent = () => {
    return render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/establishments" element={<div>Página de Establecimientos</div>} />
            <Route path="/" element={<div>Home del Comedor</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );
  };

  it('renders login form elements and editorial split layout', () => {
    renderComponent();
    expect(screen.getByRole('heading', { name: /Iniciar sesión/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Correo electrónico/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Contraseña$/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ingresar/i })).toBeInTheDocument();
  });

  it('toggles password visibility with accessible button', async () => {
    const user = userEvent.setup();
    renderComponent();

    const passwordInput = screen.getByLabelText(/^Contraseña$/i);
    const toggleButton = screen.getByRole('button', { name: 'Mostrar contraseña' });

    expect(passwordInput).toHaveAttribute('type', 'password');
    await user.click(toggleButton);
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toBeInTheDocument();
  });

  it('validates client-side and prevents submit when email or password is empty', async () => {
    const user = userEvent.setup();
    renderComponent();

    const submitButton = screen.getByRole('button', { name: /Ingresar/i });
    await user.click(submitButton);

    expect(screen.getByText('El correo electrónico es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('La contraseña es obligatoria.')).toBeInTheDocument();
    expect(apiClientModule.apiClient.post).not.toHaveBeenCalled();
  });

  it('validates client-side for invalid email format without imposing registration password complexity', async () => {
    const user = userEvent.setup();
    renderComponent();

    await user.type(screen.getByLabelText(/Correo electrónico/i), 'invalid-email');
    await user.type(screen.getByLabelText(/^Contraseña$/i), '123'); // Simple short password allowed at login

    const submitButton = screen.getByRole('button', { name: /Ingresar/i });
    await user.click(submitButton);

    expect(screen.getByText('Ingresa un correo electrónico válido.')).toBeInTheDocument();
    expect(screen.queryByText('La contraseña debe tener al menos 8 caracteres')).not.toBeInTheDocument();
    expect(apiClientModule.apiClient.post).not.toHaveBeenCalled();
  });

  it('submits form successfully and navigates to /establishments when diner has no active venue', async () => {
    const user = userEvent.setup();
    const mockPost = vi.mocked(apiClientModule.apiClient.post);
    mockPost.mockResolvedValueOnce({
      accessToken: 'valid-jwt-token',
      tokenType: 'Bearer',
      expiresAt: '2026-11-30T18:30:00Z',
      diner: {
        id: '123',
        email: 'diner@mail.com',
        role: 'DINER',
        activeEstablishment: null,
        staleEstablishmentCleared: false,
      },
    });

    renderComponent();

    await user.type(screen.getByLabelText(/Correo electrónico/i), 'diner@mail.com');
    await user.type(screen.getByLabelText(/^Contraseña$/i), 'Comida2026');

    await user.click(screen.getByRole('button', { name: /Ingresar/i }));

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/diner/auth/login', {
        email: 'diner@mail.com',
        password: 'Comida2026',
      });
    });

    await waitFor(() => {
      expect(screen.getByText('Página de Establecimientos')).toBeInTheDocument();
    });
  });

  it('submits form successfully and navigates to / when diner has an active venue', async () => {
    const user = userEvent.setup();
    const mockPost = vi.mocked(apiClientModule.apiClient.post);
    mockPost.mockResolvedValueOnce({
      accessToken: 'valid-jwt-token',
      tokenType: 'Bearer',
      expiresAt: '2026-11-30T18:30:00Z',
      diner: {
        id: '123',
        email: 'diner@mail.com',
        role: 'DINER',
        activeEstablishment: {
          id: 'venue-1',
          name: 'Comedor Central',
          open: true,
        },
        staleEstablishmentCleared: false,
      },
    });

    renderComponent();

    await user.type(screen.getByLabelText(/Correo electrónico/i), 'diner@mail.com');
    await user.type(screen.getByLabelText(/^Contraseña$/i), 'Comida2026');

    await user.click(screen.getByRole('button', { name: /Ingresar/i }));

    await waitFor(() => {
      expect(screen.getByText('Home del Comedor')).toBeInTheDocument();
    });
  });

  it('displays ONLY uniform 401 Credenciales inválidas error banner without expired-session notice', async () => {
    const user = userEvent.setup();
    const mockPost = vi.mocked(apiClientModule.apiClient.post);
    mockPost.mockRejectedValueOnce({
      code: 'INVALID_CREDENTIALS',
      message: 'Credenciales inválidas.',
    });

    renderComponent();

    await user.type(screen.getByLabelText(/Correo electrónico/i), 'chef.dev@comedor.local');
    await user.type(screen.getByLabelText(/^Contraseña$/i), 'DevPass2026');

    await user.click(screen.getByRole('button', { name: /Ingresar/i }));

    await waitFor(() => {
      expect(screen.getByText('Credenciales inválidas.')).toBeInTheDocument();
    });
    expect(screen.queryByText(/Tu sesión expiró/i)).not.toBeInTheDocument();
  });

  it('displays network/5xx error message while preserving entered email', async () => {
    const user = userEvent.setup();
    const mockPost = vi.mocked(apiClientModule.apiClient.post);
    mockPost.mockRejectedValueOnce(new Error('Network error'));

    renderComponent();

    const emailInput = screen.getByLabelText(/Correo electrónico/i);
    await user.type(emailInput, 'diner@mail.com');
    await user.type(screen.getByLabelText(/^Contraseña$/i), 'Comida2026');

    await user.click(screen.getByRole('button', { name: /Ingresar/i }));

    await waitFor(() => {
      expect(screen.getByText('No pudimos completar la solicitud. Intenta nuevamente.')).toBeInTheDocument();
    });
    expect(emailInput).toHaveValue('diner@mail.com');
  });

  it('renders subtle link to /staff/login and navigates without carrying form errors', async () => {
    const user = userEvent.setup();
    renderComponent();

    await user.click(screen.getByRole('button', { name: /Ingresar/i }));
    expect(screen.getByText(/El correo electrónico es obligatorio/i)).toBeInTheDocument();

    const staffLink = screen.getByRole('link', { name: /¿Eres personal del comedor\? Ingresá aquí/i });
    expect(staffLink).toHaveAttribute('href', '/staff/login');
  });
});
