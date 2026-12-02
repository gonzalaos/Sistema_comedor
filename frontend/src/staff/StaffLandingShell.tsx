import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowClockwise, Buildings, ChefHat, ClipboardText, SignOut, SlidersHorizontal } from '@phosphor-icons/react';
import { apiClient, ApiError } from '../api/apiClient';
import { StaffProfile, StaffRole } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { AlertBanner } from '../components/ui/AlertBanner';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { TopBar } from '../components/ui/TopBar';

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
    icon: <SlidersHorizontal size={22} weight="duotone" className="text-[#2563EB]" aria-hidden="true" />,
  },
  CHEF: {
    label: 'Chef',
    title: 'Panel de Cocina',
    description:
      'Aquí visualizarás la cola de pedidos entrantes en tiempo real, las fichas de recetas y el control de preparación.',
    icon: <ChefHat size={22} weight="duotone" className="text-[#2563EB]" aria-hidden="true" />,
  },
  COUNTER_MANAGER: {
    label: 'Encargado de mostrador',
    title: 'Panel de Mostrador',
    description:
      'Aquí monitorearás los pedidos listos para retiro y validarás el código numérico de entrega con cada comensal.',
    icon: <ClipboardText size={22} weight="duotone" className="text-[#2563EB]" aria-hidden="true" />,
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

  const signOutAction = (
    <SecondaryButton
      type="button"
      variant="ghost-dark"
      onClick={handleSignOut}
      className="text-xs font-semibold"
    >
      <SignOut size={16} aria-hidden="true" />
      <span>Cerrar sesión</span>
    </SecondaryButton>
  );

  if (isLoading) {
    return (
      <div
        data-testid="staff-loading-skeleton"
        className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] flex flex-col"
      >
        <TopBar rightContent={signOutAction} />
        <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8 space-y-6">
          <div className="h-24 rounded-2xl bg-[#E2E8F0] animate-pulse motion-reduce:animate-none" />
          <div className="h-44 rounded-2xl bg-[#E2E8F0] animate-pulse motion-reduce:animate-none" />
        </main>
      </div>
    );
  }

  if (isError) {
    const errorMessage =
      error instanceof ApiError
        ? error.message
        : 'No pudimos completar la solicitud. Intenta nuevamente.';

    return (
      <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] flex flex-col">
        <TopBar rightContent={signOutAction} />
        <main className="flex-1 flex items-center justify-center px-4 py-8">
          <SurfaceCard className="w-full max-w-md p-6">
            <AlertBanner variant="error" message={errorMessage} />
            <div className="mt-5 flex items-center gap-3">
              <PrimaryButton type="button" onClick={() => refetch()} className="w-auto px-4 py-2.5 gap-2">
                <ArrowClockwise size={16} aria-hidden="true" />
                <span>Reintentar</span>
              </PrimaryButton>
              <SecondaryButton type="button" onClick={handleSignOut}>
                <SignOut size={16} aria-hidden="true" />
                <span>Cerrar sesión</span>
              </SecondaryButton>
            </div>
          </SurfaceCard>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <TopBar rightContent={signOutAction} />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <SurfaceCard className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge variant="accent">{config.label}</StatusBadge>
                {data && (
                  <StatusBadge variant={data.establishment.open ? 'success' : 'neutral'} dot>
                    {data.establishment.open ? 'Abierto' : 'Cerrado'}
                  </StatusBadge>
                )}
              </div>
              <div className="flex items-center gap-2 text-[#0F172A]">
                <Buildings size={18} weight="duotone" className="text-[#475569]" aria-hidden="true" />
                <h1 className="text-2xl font-bold tracking-tight">
                  {data?.establishment.name}
                </h1>
              </div>
              <p className="text-sm text-[#475569]">{data?.email}</p>
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-8">
          <div className="flex items-center gap-3">
            {config.icon}
            <h2 className="text-xl font-bold text-[#0F172A]">
              {config.title}
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            {config.description}
          </p>
        </SurfaceCard>
      </main>
    </div>
  );
};
