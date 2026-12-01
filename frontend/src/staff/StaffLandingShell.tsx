import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Buildings, ChefHat, ClipboardText, SignOut, SlidersHorizontal, WarningCircle } from '@phosphor-icons/react';
import { apiClient, ApiError } from '../api/apiClient';
import { StaffProfile, StaffRole } from '../api/types';
import { useAuth } from '../auth/AuthContext';

interface RoleConfig {
  label: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}

const ROLE_CONFIG: Record<StaffRole, RoleConfig> = {
  ADMIN: {
    label: 'Administrador',
    title: 'Panel de Administración',
    description:
      'Aquí gestionarás los horarios de apertura, las cuentas del personal, el inventario y la aprobación de platos en los próximos módulos.',
    icon: <SlidersHorizontal size={22} weight="duotone" className="text-[#B45309]" aria-hidden="true" />,
  },
  CHEF: {
    label: 'Chef',
    title: 'Panel de Cocina',
    description:
      'Aquí visualizarás la cola de pedidos entrantes en tiempo real, las fichas de recetas y el control de preparación.',
    icon: <ChefHat size={22} weight="duotone" className="text-[#B45309]" aria-hidden="true" />,
  },
  COUNTER_MANAGER: {
    label: 'Encargado de mostrador',
    title: 'Panel de Mostrador',
    description:
      'Aquí monitorearás los pedidos listos para retiro y validarás el código numérico de entrega con cada comensal.',
    icon: <ClipboardText size={22} weight="duotone" className="text-[#B45309]" aria-hidden="true" />,
  },
};

export const StaffLandingShell: React.FC<{
  role: StaffRole;
  contextEndpoint: string;
}> = ({ role, contextEndpoint }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { logout } = useAuth();
  const config = ROLE_CONFIG[role];

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['staff', 'context', role],
    queryFn: () => apiClient.get<StaffProfile>(contextEndpoint),
  });

  const handleSignOut = () => {
    queryClient.clear();
    logout();
    navigate('/staff/login', { replace: true });
  };

  if (isLoading) {
    return (
      <div
        data-testid="staff-loading-skeleton"
        className="min-h-[100dvh] bg-[#FAF9F6] px-4 py-10 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="h-20 rounded-2xl bg-stone-200/70" />
          <div className="h-44 rounded-2xl bg-stone-200/70" />
        </div>
      </div>
    );
  }

  if (isError) {
    const errorMessage =
      error instanceof ApiError
        ? error.message
        : 'No pudimos completar la solicitud. Intenta nuevamente.';

    return (
      <div className="min-h-[100dvh] bg-[#FAF9F6] flex items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <div role="alert" className="flex items-start gap-3 text-sm text-red-900">
            <WarningCircle size={20} weight="fill" className="shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-xl bg-[#B45309] px-4 py-2 text-sm font-semibold text-white hover:bg-[#92400E]"
            >
              Reintentar
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-[#18181B] hover:bg-stone-50"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#FAF9F6] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-[#B45309] border border-amber-200">
                {config.label}
              </span>
              {data && (
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    data.establishment.open
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-stone-100 text-stone-700 border border-stone-200'
                  }`}
                >
                  {data.establishment.open ? 'Abierto' : 'Cerrado'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[#18181B]">
              <Buildings size={18} weight="duotone" className="text-stone-500" aria-hidden="true" />
              <h1 className="font-['Outfit'] text-2xl font-semibold tracking-tight">
                {data?.establishment.name}
              </h1>
            </div>
            <p className="text-sm text-[#52525B]">{data?.email}</p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-[#18181B] hover:bg-stone-50 active:scale-[0.99]"
          >
            <SignOut size={18} aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </header>

        <main className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <div className="flex items-center gap-3">
            {config.icon}
            <h2 className="font-['Outfit'] text-xl font-semibold text-[#18181B]">
              {config.title}
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#52525B]">
            {config.description}
          </p>
        </main>
      </div>
    </div>
  );
};
