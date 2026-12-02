import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Storefront, SignOut, ArrowsLeftRight, CookingPot } from '@phosphor-icons/react';
import { useAuth } from '../auth/AuthContext';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { AlertBanner } from '../components/ui/AlertBanner';
import { TopBar } from '../components/ui/TopBar';

export const DinerHomePage: React.FC = () => {
  const navigate = useNavigate();
  const { diner, activeEstablishment, logout } = useAuth();

  if (!activeEstablishment) {
    return null;
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <TopBar
        rightContent={
          <>
            {diner?.email && (
              <span className="hidden sm:inline text-xs text-[#CBD5E1] truncate max-w-[220px]">
                {diner.email}
              </span>
            )}
            <SecondaryButton
              type="button"
              variant="ghost-dark"
              onClick={handleLogout}
              className="text-xs font-semibold"
            >
              <SignOut size={16} aria-hidden="true" />
              <span>Cerrar sesión</span>
            </SecondaryButton>
          </>
        }
      />

      <main className="flex-1 w-full max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6">
        <SurfaceCard className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge variant="accent" className="px-3 py-1 text-xs">
                  <Storefront size={14} weight="bold" aria-hidden="true" />
                  <span>Comedor activo</span>
                </StatusBadge>
                <StatusBadge
                  variant={activeEstablishment.open ? 'success' : 'neutral'}
                  dot
                  className="px-3 py-1 text-xs"
                >
                  {activeEstablishment.open ? 'Abierto' : 'Cerrado'}
                </StatusBadge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
                {activeEstablishment.name}
              </h1>
              {diner?.email && (
                <p className="text-xs text-[#475569] sm:hidden">
                  Sesión activa: {diner.email}
                </p>
              )}
            </div>

            <SecondaryButton
              type="button"
              onClick={() => navigate('/establishments')}
              className="text-xs font-semibold self-start sm:self-center shrink-0"
            >
              <ArrowsLeftRight size={16} aria-hidden="true" />
              <span>Cambiar establecimiento</span>
            </SecondaryButton>
          </div>
        </SurfaceCard>

        {!activeEstablishment.open && (
          <AlertBanner
            variant="warning"
            role="status"
            message="Actualmente este establecimiento se encuentra cerrado para la toma de pedidos presenciales o anticipados."
          />
        )}

        <SurfaceCard className="p-10 sm:p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center mx-auto text-[#2563EB]">
            <CookingPot size={32} weight="duotone" aria-hidden="true" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h2 className="text-xl font-bold text-[#0F172A]">
              Catálogo disponible próximamente
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              El menú del día, selección de platos y carrito de compras para {activeEstablishment.name} estarán habilitados en la próxima versión.
            </p>
          </div>
        </SurfaceCard>
      </main>
    </div>
  );
};
