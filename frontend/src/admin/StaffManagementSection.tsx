import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowClockwise, Plus, UsersThree, X } from '@phosphor-icons/react';
import { apiClient, ApiError } from '../api/apiClient';
import {
  CreateStaffPayload,
  CreateStaffResponse,
  StaffMember,
  StaffRole,
  UpdateStaffRolePayload,
} from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { AlertBanner } from '../components/ui/AlertBanner';
import { FormInput } from '../components/ui/FormInput';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { OneTimeCredentialsPanel } from './OneTimeCredentialsPanel';

const EMAIL_PATTERN = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

const ROLE_OPTIONS: { value: StaffRole; label: string }[] = [
  { value: 'CHEF', label: 'Chef' },
  { value: 'COUNTER_MANAGER', label: 'Encargado de mostrador' },
  { value: 'ADMIN', label: 'Administrador' },
];

type FieldErrors = Partial<Record<'firstName' | 'lastName' | 'contactEmail' | 'role', string>>;

export const StaffManagementSection: React.FC = () => {
  const queryClient = useQueryClient();
  const { sessionUser, updateSessionRole } = useAuth();
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [role, setRole] = useState<StaffRole>('CHEF');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [rosterError, setRosterError] = useState<string | null>(null);
  const [rosterSuccess, setRosterSuccess] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<CreateStaffResponse | null>(null);

  const {
    data: rawRoster,
    isLoading: isRosterLoading,
    isError: isRosterError,
    error: rosterLoadError,
    refetch: refetchRoster,
  } = useQuery<StaffMember[]>({
    queryKey: ['admin', 'staff'],
    queryFn: () => apiClient.get<StaffMember[]>('/admin/staff'),
  });
  const roster = Array.isArray(rawRoster) ? rawRoster : [];

  const resetForm = () => {
    setFirstName('');
    setLastName('');
    setContactEmail('');
    setRole('CHEF');
    setFieldErrors({});
    setFormError(null);
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreateStaffPayload) =>
      apiClient.post<CreateStaffResponse>('/admin/staff', payload),
    onSuccess: (response) => {
      // Plaintext credentials live only in component state and are never persisted
      setCredentials(response);
      setIsPanelOpen(false);
      resetForm();
      void queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        const mapped: FieldErrors = {};
        if (err.fieldErrors) {
          for (const [key, msg] of Object.entries(err.fieldErrors)) {
            if (key === 'firstName' || key === 'lastName' || key === 'contactEmail' || key === 'role') {
              mapped[key] = msg;
            }
          }
        }
        setFieldErrors(mapped);
        setFormError(Object.keys(mapped).length > 0 ? null : err.message);
      } else {
        setFormError('No pudimos completar la solicitud. Intenta nuevamente.');
      }
    },
  });

  const roleMutation = useMutation({
    mutationFn: ({ staffId, nextRole }: { staffId: string; nextRole: StaffRole }) =>
      apiClient.patch<StaffMember>(`/admin/staff/${staffId}/role`, {
        role: nextRole,
      } satisfies UpdateStaffRolePayload),
    onSuccess: (updated) => {
      setRosterError(null);
      const roleLabel = ROLE_OPTIONS.find((opt) => opt.value === updated.role)?.label ?? updated.role;
      setRosterSuccess(`Rol de ${updated.firstName} ${updated.lastName} actualizado a ${roleLabel}.`);
      queryClient.setQueryData<StaffMember[]>(['admin', 'staff'], (prev) =>
        prev ? prev.map((member) => (member.id === updated.id ? updated : member)) : prev
      );
      if (sessionUser && updated.id === sessionUser.id) {
        updateSessionRole(updated.role);
      }
    },
    onError: (err) => {
      setRosterSuccess(null);
      setRosterError(
        err instanceof ApiError
          ? err.message
          : 'No pudimos actualizar el rol del empleado. Intenta nuevamente.'
      );
    },
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const errors: FieldErrors = {};
    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    const trimmedEmail = contactEmail.trim();

    if (!trimmedFirst) {
      errors.firstName = 'El nombre es obligatorio.';
    } else if (trimmedFirst.length > 80) {
      errors.firstName = 'El nombre no puede superar los 80 caracteres.';
    }
    if (!trimmedLast) {
      errors.lastName = 'El apellido es obligatorio.';
    } else if (trimmedLast.length > 80) {
      errors.lastName = 'El apellido no puede superar los 80 caracteres.';
    }
    if (trimmedEmail.length > 254 || !EMAIL_PATTERN.test(trimmedEmail)) {
      errors.contactEmail = 'Ingresa un correo personal válido.';
    }

    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length > 0) {
      return;
    }

    createMutation.mutate({
      firstName: trimmedFirst,
      lastName: trimmedLast,
      contactEmail: trimmedEmail,
      role,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#475569]">
          Da de alta a tu equipo y asigna su rol operativo en el establecimiento.
        </p>
        {!isPanelOpen && (
          <PrimaryButton
            type="button"
            onClick={() => setIsPanelOpen(true)}
            className="w-auto px-4 gap-2"
          >
            <Plus size={16} weight="bold" aria-hidden="true" />
            <span>Dar de alta empleado</span>
          </PrimaryButton>
        )}
      </div>

      {credentials && (
        <OneTimeCredentialsPanel credentials={credentials} onDismiss={() => setCredentials(null)} />
      )}

      {isPanelOpen && (
        <SurfaceCard className="p-5">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F172A]">Nuevo empleado</h2>
              <button
                type="button"
                aria-label="Cerrar formulario"
                onClick={() => {
                  setIsPanelOpen(false);
                  resetForm();
                }}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#475569] hover:bg-[#F1F5F9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {formError && <AlertBanner variant="error" message={formError} />}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormInput
                id="staff-first-name"
                label="Nombre"
                value={firstName}
                error={fieldErrors.firstName}
                onChange={(e) => setFirstName(e.target.value)}
                autoComplete="off"
              />
              <FormInput
                id="staff-last-name"
                label="Apellido"
                value={lastName}
                error={fieldErrors.lastName}
                onChange={(e) => setLastName(e.target.value)}
                autoComplete="off"
              />
              <FormInput
                id="staff-contact-email"
                label="Email personal (notificación)"
                type="email"
                value={contactEmail}
                error={fieldErrors.contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                autoComplete="off"
              />
              <div>
                <label htmlFor="staff-role" className="block text-xs font-semibold text-[#334155] mb-1.5">
                  Rol inicial
                </label>
                <select
                  id="staff-role"
                  value={role}
                  aria-invalid={Boolean(fieldErrors.role)}
                  aria-describedby={fieldErrors.role ? 'staff-role-error' : undefined}
                  onChange={(e) => setRole(e.target.value as StaffRole)}
                  className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB]"
                >
                  {ROLE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.role && (
                  <p id="staff-role-error" role="alert" className="mt-1.5 text-xs text-[#DC2626] font-medium">
                    {fieldErrors.role}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <PrimaryButton
                type="submit"
                isLoading={createMutation.isPending}
                className="w-auto px-5"
              >
                Crear cuenta
              </PrimaryButton>
              <SecondaryButton
                type="button"
                onClick={() => {
                  setIsPanelOpen(false);
                  resetForm();
                }}
              >
                Cancelar
              </SecondaryButton>
            </div>
          </form>
        </SurfaceCard>
      )}

      {rosterError && (
        <AlertBanner
          variant="error"
          message={rosterError}
          onDismiss={() => setRosterError(null)}
        />
      )}

      {rosterSuccess && (
        <AlertBanner
          variant="warning"
          role="status"
          message={rosterSuccess}
          onDismiss={() => setRosterSuccess(null)}
          className="border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]"
        />
      )}

      {isRosterLoading ? (
        <SurfaceCard className="p-6">
          <div data-testid="staff-roster-skeleton" className="space-y-3">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-12 rounded-xl bg-[#E2E8F0] animate-pulse motion-reduce:animate-none"
              />
            ))}
          </div>
        </SurfaceCard>
      ) : isRosterError ? (
        <SurfaceCard className="p-6 space-y-4">
          <AlertBanner
            variant="error"
            message={
              rosterLoadError instanceof ApiError
                ? rosterLoadError.message
                : 'No pudimos cargar la nómina de personal.'
            }
          />
          <SecondaryButton type="button" onClick={() => refetchRoster()}>
            <ArrowClockwise size={16} aria-hidden="true" />
            <span>Reintentar</span>
          </SecondaryButton>
        </SurfaceCard>
      ) : roster.length === 0 ? (
        <SurfaceCard className="p-8 text-center space-y-2">
          <UsersThree size={32} className="mx-auto text-[#64748B]" aria-hidden="true" />
          <p className="text-sm font-medium text-[#0F172A]">
            Todavía no hay empleados registrados en este establecimiento.
          </p>
        </SurfaceCard>
      ) : (
        <SurfaceCard className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <th scope="col" className="py-3.5 px-5">Nombre completo</th>
                <th scope="col" className="py-3.5 px-5">Email corporativo</th>
                <th scope="col" className="py-3.5 px-5">Email personal</th>
                <th scope="col" className="py-3.5 px-5">Rol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {roster.map((member) => {
                const fullName = `${member.firstName} ${member.lastName}`.trim();
                const isUpdatingThis =
                  roleMutation.isPending && roleMutation.variables?.staffId === member.id;

                return (
                  <tr key={member.id} className="bg-white hover:bg-[#F8FAFC]/60 transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-[#0F172A]">{fullName}</td>
                    <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-[#334155]">
                      {member.corporateEmail}
                    </td>
                    <td className="py-3.5 px-5 text-xs text-[#475569]">{member.contactEmail}</td>
                    <td className="py-3.5 px-5">
                      <select
                        aria-label={`Rol de ${fullName}`}
                        value={member.role}
                        disabled={isUpdatingThis}
                        onChange={(e) =>
                          roleMutation.mutate({
                            staffId: member.id,
                            nextRole: e.target.value as StaffRole,
                          })
                        }
                        className="min-h-[44px] px-3 py-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] disabled:opacity-60"
                      >
                        {ROLE_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {roster.length === 1 && roster[0].role === 'ADMIN' && (
            <div className="px-5 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#475569]">
              Solo hay un administrador activo. Da de alta más empleados para delegar cocina o mostrador.
            </div>
          )}
        </SurfaceCard>
      )}
    </div>
  );
};
