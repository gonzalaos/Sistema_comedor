import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowClockwise,
  Buildings,
  CookingPot,
  ListChecks,
  Package,
  SignOut,
} from '@phosphor-icons/react';
import { apiClient, ApiError } from '../api/apiClient';
import { StaffProfile } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { AlertBanner } from '../components/ui/AlertBanner';
import { SearchInput } from '../components/ui/SearchInput';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { TopBar } from '../components/ui/TopBar';
import { KitchenIngredient, listKitchenIngredients } from '../services/inventoryApi';

const UPCOMING_KITCHEN_MODULES = [
  { id: 'recipes', label: 'Recetas y fichas', sprint: 'Sprint 2', icon: CookingPot },
  { id: 'orders', label: 'Pedidos en cocina', sprint: 'Sprint 4', icon: ListChecks },
] as const;

function formatQuantity(value: number): string {
  return Number.isInteger(value)
    ? String(value)
    : value.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 3 });
}

function extractApiMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export const KitchenWorkspacePage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { sessionUser, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

  const { data: contextProfile } = useQuery<StaffProfile>({
    queryKey: ['staff', 'context', 'CHEF'],
    queryFn: () => apiClient.get<StaffProfile>('/kitchen/context'),
  });

  const {
    data: rawIngredients,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery<KitchenIngredient[]>({
    queryKey: ['kitchen', 'ingredients'],
    queryFn: () => listKitchenIngredients(),
    staleTime: 0,
  });

  const ingredients = Array.isArray(rawIngredients) ? rawIngredients : [];

  const filteredIngredients = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    if (!normalized) {
      return ingredients;
    }
    return ingredients.filter((item) => item.name.toLowerCase().includes(normalized));
  }, [ingredients, searchQuery]);

  const staffSession =
    sessionUser && 'establishment' in sessionUser ? sessionUser : null;
  const establishmentName =
    contextProfile?.establishment?.name ??
    staffSession?.establishment?.name ??
    'Comedor asignado';
  const isOpenNow =
    contextProfile?.establishment?.open ?? staffSession?.establishment?.open ?? false;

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

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <TopBar rightContent={signOutAction} />

      <div className="flex-1 grid grid-cols-1 md:grid-cols-[260px_1fr]">
        <aside
          aria-label="Navegación de cocina"
          className="bg-white border-b md:border-b-0 md:border-r border-[#E2E8F0] px-4 py-5 md:py-6 flex flex-col gap-6"
        >
          <div className="pb-5 border-b border-[#E2E8F0] space-y-2.5">
            <div className="flex items-start gap-2.5">
              <Buildings
                size={20}
                weight="duotone"
                className="text-[#2563EB] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0F172A] leading-snug truncate">
                  {establishmentName}
                </p>
                <p className="text-xs font-medium text-[#475569] mt-0.5">Chef</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge variant={isOpenNow ? 'success' : 'neutral'} dot>
                {isOpenNow ? 'Abierto' : 'Cerrado'}
              </StatusBadge>
            </div>
          </div>

          <nav aria-label="Módulos de cocina" className="flex flex-col gap-1.5">
            <span className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
              Operación actual
            </span>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              aria-current="page"
              className="min-h-[44px] w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold bg-[#EFF6FF] text-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 cursor-pointer"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Package size={18} weight="fill" aria-hidden="true" />
                <span className="truncate">Ingredientes</span>
              </span>
              <span className="font-mono text-xs tabular-nums px-2 py-0.5 rounded-full bg-white/80 border border-[#E2E8F0] text-[#0F172A]">
                {ingredients.length}
              </span>
            </button>
          </nav>

          <div className="hidden md:flex flex-col gap-1 pt-2 border-t border-[#E2E8F0]">
            <span className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
              Próximos módulos
            </span>
            {UPCOMING_KITCHEN_MODULES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  aria-disabled="true"
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#64748B] select-none"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon size={16} aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#F1F5F9] text-[#475569]">
                    {item.sprint}
                  </span>
                </div>
              );
            })}
          </div>
        </aside>

        <main className="p-4 sm:p-6 lg:p-8 min-w-0">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
                  Catálogo de ingredientes
                </h1>
                <p className="mt-1 text-sm text-[#475569]">
                  Disponibilidad actual en depósito para {establishmentName} (solo lectura).
                </p>
              </div>
              <SecondaryButton
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="self-start sm:self-auto"
              >
                <ArrowClockwise
                  size={16}
                  className={isFetching ? 'animate-spin' : ''}
                  aria-hidden="true"
                />
                <span>Actualizar</span>
              </SecondaryButton>
            </div>

            <div className="w-full sm:max-w-sm">
              <SearchInput
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onClear={() => setSearchQuery('')}
                placeholder="Buscar ingrediente por nombre..."
                aria-label="Buscar ingrediente por nombre"
              />
            </div>

            {isLoading ? (
              <SurfaceCard className="p-6">
                <div data-testid="kitchen-loading-skeleton" className="space-y-3">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className="h-12 animate-pulse rounded-xl bg-[#E2E8F0]/70 motion-reduce:animate-none"
                    />
                  ))}
                </div>
              </SurfaceCard>
            ) : isError ? (
              <div className="space-y-3">
                <AlertBanner
                  variant="error"
                  message={extractApiMessage(
                    error,
                    'No pudimos cargar el catálogo de ingredientes de cocina.'
                  )}
                />
                <div>
                  <SecondaryButton type="button" onClick={() => refetch()}>
                    Reintentar
                  </SecondaryButton>
                </div>
              </div>
            ) : filteredIngredients.length === 0 ? (
              <SurfaceCard className="p-10 text-center">
                <Package size={36} className="mx-auto text-[#64748B]" aria-hidden="true" />
                <p className="mt-3 text-base font-semibold text-[#0F172A]">
                  No hay ingredientes disponibles
                </p>
                <p className="mt-1 text-sm text-[#475569]">
                  {searchQuery.trim()
                    ? 'No se encontraron ingredientes activos que coincidan con tu búsqueda.'
                    : 'El administrador todavía no habilitó ingredientes activos en este establecimiento.'}
                </p>
              </SurfaceCard>
            ) : (
              <SurfaceCard className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#475569]">
                        <th className="px-4 py-3">Ingrediente</th>
                        <th className="px-4 py-3">Unidad</th>
                        <th className="px-4 py-3 text-right">Stock disponible</th>
                        <th className="px-4 py-3">Disponibilidad</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {filteredIngredients.map((item) => {
                        const outOfStock = item.totalStock <= 0;
                        return (
                          <tr
                            key={item.id}
                            data-testid={`kitchen-ingredient-${item.id}`}
                            className="transition hover:bg-[#F8FAFC]/80"
                          >
                            <td className="px-4 py-3.5 font-medium text-[#0F172A]">{item.name}</td>
                            <td className="px-4 py-3.5 text-[#475569]">{item.unit}</td>
                            <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-[#0F172A]">
                              {formatQuantity(item.totalStock)}
                            </td>
                            <td className="px-4 py-3.5">
                              {outOfStock ? (
                                <StatusBadge
                                  variant="warning"
                                  dot
                                  dotColorClass="bg-[#DC2626]"
                                  className="!bg-[#FEF2F2] !text-[#991B1B] !border-[#FECACA]"
                                >
                                  Sin stock
                                </StatusBadge>
                              ) : (
                                <StatusBadge variant="success" dot>
                                  Disponible
                                </StatusBadge>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </SurfaceCard>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
