import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StaffManagementSection } from './StaffManagementSection';
import * as apiClientModule from '../api/apiClient';
import { ApiError } from '../api/apiClient';
import { CreateStaffResponse } from '../api/types';

const CREATED: CreateStaffResponse = {
  staff: {
    id: 'staff-9',
    firstName: 'Sofía',
    lastName: 'Martínez',
    corporateEmail: 'sofia.martinez@comedor-central.com',
    contactEmail: 'sofia@gmail.com',
    role: 'CHEF',
    active: true,
    createdAt: '2026-12-03T12:55:00Z',
  },
  temporaryPassword: 'K9mP4xQ2nR8v',
  emailSent: true,
  emailWarning: null,
};

describe('StaffManagementSection onboarding', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const renderSection = () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={queryClient}>
        <StaffManagementSection />
      </QueryClientProvider>
    );
  };

  const openPanel = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('button', { name: /dar de alta empleado/i }));
  };

  const fillForm = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.type(screen.getByLabelText('Nombre'), 'Sofía');
    await user.type(screen.getByLabelText('Apellido'), 'Martínez');
    await user.type(screen.getByLabelText(/email personal/i), 'sofia@gmail.com');
    await user.selectOptions(screen.getByLabelText('Rol inicial'), 'CHEF');
  };

  it('opens inline onboarding panel with operational roles only (no Comensal)', async () => {
    const user = userEvent.setup();
    renderSection();

    expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument();
    await openPanel(user);

    expect(screen.getByLabelText('Nombre')).toBeInTheDocument();
    expect(screen.getByLabelText('Apellido')).toBeInTheDocument();
    expect(screen.getByLabelText(/email personal/i)).toBeInTheDocument();
    const roleSelect = screen.getByLabelText('Rol inicial');
    const optionTexts = Array.from(roleSelect.querySelectorAll('option')).map((o) => o.textContent);
    expect(optionTexts).toEqual(
      expect.arrayContaining(['Administrador', 'Chef', 'Encargado de mostrador'])
    );
    expect(optionTexts.join(' ')).not.toMatch(/comensal/i);
  });

  it('shows inline Spanish validation errors without calling the API', async () => {
    const user = userEvent.setup();
    const postSpy = vi.spyOn(apiClientModule.apiClient, 'post');
    renderSection();
    await openPanel(user);

    await user.type(screen.getByLabelText(/email personal/i), 'no-es-email');
    await user.click(screen.getByRole('button', { name: /crear cuenta/i }));

    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El apellido es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('Ingresa un correo personal válido.')).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();
  });

  it('creates the employee and reveals one-time credentials with copy and dismiss actions', async () => {
    const user = userEvent.setup();
    const postSpy = vi.spyOn(apiClientModule.apiClient, 'post').mockResolvedValue(CREATED);
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    renderSection();
    await openPanel(user);
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: /crear cuenta/i }));

    await waitFor(() => {
      expect(screen.getByText('sofia.martinez@comedor-central.com')).toBeInTheDocument();
    });
    expect(postSpy).toHaveBeenCalledWith('/admin/staff', {
      firstName: 'Sofía',
      lastName: 'Martínez',
      contactEmail: 'sofia@gmail.com',
      role: 'CHEF',
    });
    const password = screen.getByText('K9mP4xQ2nR8v');
    expect(password.className).toContain('font-mono');
    expect(password.className).toContain('tabular-nums');
    expect(screen.queryByText(/no pudimos enviar el correo/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /copiar credenciales/i }));
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining('sofia.martinez@comedor-central.com')
    );

    await user.click(screen.getByRole('button', { name: /entendido/i }));
    expect(screen.queryByText('K9mP4xQ2nR8v')).not.toBeInTheDocument();
    expect(localStorage.getItem('auth_profile') ?? '').not.toContain('K9mP4xQ2nR8v');
  });

  it('shows SMTP warning alert when the email could not be sent', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClientModule.apiClient, 'post').mockResolvedValue({
      ...CREATED,
      emailSent: false,
      emailWarning:
        'La cuenta fue creada, pero no pudimos enviar el correo automático. Comparte las credenciales manualmente.',
    });
    renderSection();
    await openPanel(user);
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: /crear cuenta/i }));

    await waitFor(() => {
      expect(screen.getByText(/no pudimos enviar el correo automático/i)).toBeInTheDocument();
    });
  });

  it('renders the duplicate personal email error from a 409 response', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClientModule.apiClient, 'post').mockRejectedValue(
      new ApiError(409, {
        code: 'CONTACT_EMAIL_ALREADY_EXISTS',
        message: 'Ya existe un empleado registrado con ese correo personal.',
        timestamp: '2026-12-03T12:00:00Z',
      })
    );
    renderSection();
    await openPanel(user);
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: /crear cuenta/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Ya existe un empleado registrado con ese correo personal.')
      ).toBeInTheDocument();
    });
  });
});
