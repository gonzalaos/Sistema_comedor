import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowClockwise, SignOut } from '@phosphor-icons/react';
import { apiClient, ApiError } from '../api/apiClient';
import { StaffProfile } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { AlertBanner } from '../components/ui/AlertBanner';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { TopBar } from '../components/ui/TopBar';
import { AdminSectionId, AdminSidebarNav } from './AdminSidebarNav';
import { InventoryManagementSection } from './InventoryManagementSection';
import { OperatingHoursSection } from './OperatingHoursSection';
import { StaffManagementSection } from './StaffManagementSection';

const DEFAULT_TIMEZONE = 'America/Argentina/Buenos_Aires';

export const AdminWorkspacePage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { logout } = useAuth();
  const [activeSection, setActiveSection] = useState<AdminSectionId>('staff');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['staff', 'context', 'ADMIN'],
    queryFn: () => apiClient.get<StaffProfile>('/admin/context'),
  });

  const handleScheduleUpdated = (openNow: boolean) => {
    queryClient.setQueryData<StaffProfile>(['staff', 'context', 'ADMIN'], (prev) => {
      if (!prev) {
        return prev;
      }
      return {
        ...prev,
        establishment: {
          ...prev.establishment,
          open: openNow,
        },
      };
    });
  };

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
        data-testid="admin-loading-skeleton"
        className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] flex flex-col"
      >
        <TopBar rightContent={signOutAction} />
        <div className="flex-1 grid grid-cols-1 md:grid-cols-[260px_1fr]">
          <div className="bg-white border-b md:border-b-0 md:border-r border-[#E2E8F0] p-6 space-y-4">
            <div className="h-16 rounded-xl bg-[#E2E8F0] animate-pulse motion-reduce:animate-none" />
            <div className="h-10 rounded-xl bg-[#E2E8F0] animate-pulse motion-reduce:animate-none" />
            <div className="h-10 rounded-xl bg-[#E2E8F0] animate-pulse motion-reduce:animate-none" />
          </div>
          <main className="p-6 md:p-8 space-y-6">
            <div className="h-12 w-64 rounded-xl bg-[#E2E8F0] animate-pulse motion-reduce:animate-none" />
            <div className="h-64 rounded-2xl bg-[#E2E8F0] animate-pulse motion-reduce:animate-none" />
          </main>
        </div>
      </div>
    );
  }

  if (isError || !data) {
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
      <div className="flex-1 grid grid-cols-1 md:grid-cols-[260px_1fr]">
        <AdminSidebarNav
          establishmentName={data.establishment.name}
          isOpenNow={data.establishment.open}
          timezone={DEFAULT_TIMEZONE}
          activeSection={activeSection}
          onSelectSection={setActiveSection}
        />

        <main className="p-4 sm:p-6 lg:p-8 min-w-0">
          <div className="max-w-5xl mx-auto space-y-6">
            {activeSection === 'staff' ? (
              <section aria-labelledby="admin-staff-heading" className="space-y-4">
                <div>
                  <h1 id="admin-staff-heading" className="text-2xl font-bold tracking-tight text-[#0F172A]">
                    Personal del establecimiento
                  </h1>
                  <p className="mt-1 text-sm text-[#475569]">
                    Administra las cuentas del equipo y asigna roles operativos para {data.establishment.name}.
                  </p>
                </div>
                <StaffManagementSection />
              </section>
            ) : activeSection === 'hours' ? (
              <section aria-labelledby="admin-hours-heading" className="space-y-4">
                <div>
                  <h1 id="admin-hours-heading" className="text-2xl font-bold tracking-tight text-[#0F172A]">
                    Días y horarios de atención
                  </h1>
                  <p className="mt-1 text-sm text-[#475569]">
                    Configura la grilla semanal de apertura y cierre para {data.establishment.name}.
                  </p>
                </div>
                <OperatingHoursSection onScheduleUpdated={handleScheduleUpdated} />
              </section>
            ) : (
              <section aria-labelledby="admin-inventory-heading" className="space-y-4">
                <div>
                  <h1 id="admin-inventory-heading" className="text-2xl font-bold tracking-tight text-[#0F172A]">
                    Inventario de ingredientes
                  </h1>
                  <p className="mt-1 text-sm text-[#475569]">
                    Gestiona la materia prima y los lotes FIFO para {data.establishment.name}.
                  </p>
                </div>
                <InventoryManagementSection />
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
