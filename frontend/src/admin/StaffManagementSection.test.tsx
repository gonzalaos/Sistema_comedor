import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../auth/AuthContext';
import { StaffManagementSection } from './StaffManagementSection';
import * as apiClientModule from '../api/apiClient';
import { ApiError } from '../api/apiClient';
import { CreateStaffResponse, StaffMember } from '../api/types';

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
    localStorage.clear();
    localStorage.setItem('auth_token', 'admin-jwt');
    localStorage.setItem(
      'auth_profile',
      JSON.stringify({
        id: 'admin-1',
        email: 'admin.dev@comedor.local',
        role: 'ADMIN',
        establishment: { id: 'est-1', name: 'Comedor Central', open: true },
      })
    );
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue([]);
  });

  const renderSection = () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StaffManagementSection />
        </AuthProvider>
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

  it('renders loading skeleton and then displays active staff roster with mono corporate email and single-admin cue', async () => {
    const roster: StaffMember[] = [
      {
        id: 'admin-1',
        firstName: 'Lucía',
        lastName: 'Fernández',
        corporateEmail: 'admin.dev@comedor.local',
        contactEmail: 'lucia@dev.local',
        role: 'ADMIN',
        active: true,
        createdAt: '2026-12-01T17:00:00Z',
      },
    ];
    let resolveGet!: (value: StaffMember[]) => void;
    vi.spyOn(apiClientModule.apiClient, 'get').mockReturnValueOnce(
      new Promise((resolve) => {
        resolveGet = resolve;
      })
    );

    renderSection();
    expect(screen.getByTestId('staff-roster-skeleton')).toBeInTheDocument();

    resolveGet(roster);

    await waitFor(() => {
      expect(screen.getByText('Lucía Fernández')).toBeInTheDocument();
    });

    const corporateEmail = screen.getByText('admin.dev@comedor.local');
    expect(corporateEmail.className).toContain('font-mono');
    expect(screen.getByText('lucia@dev.local')).toBeInTheDocument();
    expect(screen.getByText(/solo hay un administrador activo/i)).toBeInTheDocument();
  });

  it('updates peer role inline and displays 409 last-admin error banner when rejected', async () => {
    const user = userEvent.setup();
    const roster: StaffMember[] = [
      {
        id: 'admin-1',
        firstName: 'Lucía',
        lastName: 'Fernández',
        corporateEmail: 'admin.dev@comedor.local',
        contactEmail: 'lucia@dev.local',
        role: 'ADMIN',
        active: true,
        createdAt: '2026-12-01T17:00:00Z',
      },
      {
        id: 'chef-1',
        firstName: 'Carlos',
        lastName: 'Gómez',
        corporateEmail: 'chef.dev@comedor.local',
        contactEmail: 'carlos@dev.local',
        role: 'CHEF',
        active: true,
        createdAt: '2026-12-01T17:05:00Z',
      },
    ];
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue(roster);
    const patchSpy = vi
      .spyOn(apiClientModule.apiClient, 'patch')
      .mockResolvedValueOnce({ ...roster[1], role: 'COUNTER_MANAGER' })
      .mockRejectedValueOnce(
        new ApiError(409, {
          code: 'LAST_ADMIN_REQUIRED',
          message: 'No puedes dejar al establecimiento sin al menos un administrador activo.',
          timestamp: '2026-12-03T12:00:00Z',
        })
      );

    renderSection();

    await waitFor(() => {
      expect(screen.getByText('Carlos Gómez')).toBeInTheDocument();
    });

    const carlosRoleSelect = screen.getByLabelText('Rol de Carlos Gómez');
    await user.selectOptions(carlosRoleSelect, 'COUNTER_MANAGER');

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith('/admin/staff/chef-1/role', { role: 'COUNTER_MANAGER' });
    });

    const luciaRoleSelect = screen.getByLabelText('Rol de Lucía Fernández');
    await user.selectOptions(luciaRoleSelect, 'CHEF');

    await waitFor(() => {
      expect(
        screen.getByText('No puedes dejar al establecimiento sin al menos un administrador activo.')
      ).toBeInTheDocument();
    });
  });

  it('syncs AuthContext session role immediately when authenticated admin demotes self', async () => {
    const user = userEvent.setup();
    const roster: StaffMember[] = [
      {
        id: 'admin-1',
        firstName: 'Lucía',
        lastName: 'Fernández',
        corporateEmail: 'admin.dev@comedor.local',
        contactEmail: 'lucia@dev.local',
        role: 'ADMIN',
        active: true,
        createdAt: '2026-12-01T17:00:00Z',
      },
      {
        id: 'admin-2',
        firstName: 'Sofía',
        lastName: 'Martínez',
        corporateEmail: 'sofia@comedor-central.com',
        contactEmail: 'sofia@dev.local',
        role: 'ADMIN',
        active: true,
        createdAt: '2026-12-01T17:05:00Z',
      },
    ];
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue(roster);
    vi.spyOn(apiClientModule.apiClient, 'patch').mockResolvedValue({
      ...roster[0],
      role: 'CHEF',
    });

    renderSection();

    await waitFor(() => {
      expect(screen.getByText('Lucía Fernández')).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText('Rol de Lucía Fernández'), 'CHEF');

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('auth_profile') || '{}').role).toBe('CHEF');
    });
  });
});
