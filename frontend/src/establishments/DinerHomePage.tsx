import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Storefront, SignOut, ArrowsLeftRight, CookingPot, Info } from '@phosphor-icons/react';
import { useAuth } from '../auth/AuthContext';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SurfaceCard } from '../components/ui/SurfaceCard';

export const DinerHomePage: React.FC = () => {
  const navigate = useNavigate();
  const { activeEstablishment, logout } = useAuth();

  if (!activeEstablishment) {
    return null;
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-[100dvh] bg-[#FAF9F6] text-[#18181B] py-8 px-4 sm:px-6 lg:px-8 selection:bg-[#B45309]/20 selection:text-[#B45309]">
      <div className="max-w-4xl mx-auto space-y-8">
        <SurfaceCard className="p-6 sm:p-8">
          <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div className="space-y-1">
              <StatusBadge variant="accent" className="px-3 py-1 text-xs uppercase tracking-widest">
                <Storefront size={16} weight="bold" />
                <span>Establecimiento Activo</span>
              </StatusBadge>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900">
                {activeEstablishment.name}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge
                variant={activeEstablishment.open ? 'success' : 'neutral'}
                className="px-3 py-1.5 text-xs"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    activeEstablishment.open ? 'bg-emerald-500 animate-pulse' : 'bg-stone-400'
                  }`}
                />
                {activeEstablishment.open ? 'Abierto' : 'Cerrado'}
              </StatusBadge>

              <SecondaryButton
                type="button"
                onClick={() => navigate('/establishments')}
                className="text-xs font-semibold"
              >
                <ArrowsLeftRight size={16} />
                <span>Cambiar establecimiento</span>
              </SecondaryButton>

              <SecondaryButton
                type="button"
                onClick={handleLogout}
                className="text-xs font-semibold"
              >
                <SignOut size={16} />
                <span>Cerrar sesión</span>
              </SecondaryButton>
            </div>
          </header>
        </SurfaceCard>

        {!activeEstablishment.open && (
          <div
            role="status"
            className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-900 text-sm shadow-sm"
          >
            <Info size={20} className="shrink-0 text-[#B45309] mt-0.5" weight="fill" />
            <div>
              <p className="font-semibold text-stone-900">Establecimiento cerrado</p>
              <p className="mt-0.5 text-stone-600">
                Actualmente este establecimiento se encuentra cerrado para la toma de pedidos presenciales o anticipados.
              </p>
            </div>
          </div>
        )}

        <section className="p-12 text-center rounded-[2.5rem] bg-white border border-stone-200/80 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.04)] space-y-4">
          <div className="w-16 h-16 rounded-full bg-stone-100 border border-stone-200 flex items-center justify-center mx-auto text-[#B45309]">
            <CookingPot size={32} weight="duotone" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h2 className="font-serif text-2xl font-semibold text-stone-900">
              Catálogo disponible próximamente
            </h2>
            <p className="text-sm text-stone-500 font-sans leading-relaxed">
              El menú gastronómico, selección de platos y canasta de compras para {activeEstablishment.name} estarán habilitados en la próxima versión.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
