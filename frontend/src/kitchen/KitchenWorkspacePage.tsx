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
import { KitchenRecipesSection } from './KitchenRecipesSection';

type AvailabilityFilter = 'ALL' | 'AVAILABLE' | 'OUT_OF_STOCK';
type KitchenTab = 'ingredients' | 'recipes';

const UPCOMING_KITCHEN_MODULES = [
  { id: 'orders', label: 'Pedidos', sprint: 'Sprint 4', icon: ListChecks },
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
  const [activeTab, setActiveTab] = useState<KitchenTab>('ingredients');
  const [searchQuery, setSearchQuery] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>('ALL');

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

  const availableCount = useMemo(
    () => ingredients.filter((item) => item.totalStock > 0).length,
    [ingredients]
  );
  const outOfStockCount = useMemo(
    () => ingredients.filter((item) => item.totalStock <= 0).length,
    [ingredients]
  );

  const filteredIngredients = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    return ingredients.filter((item) => {
      if (availabilityFilter === 'AVAILABLE' && item.totalStock <= 0) {
        return false;
      }
      if (availabilityFilter === 'OUT_OF_STOCK' && item.totalStock > 0) {
        return false;
      }
      if (!normalized) {
        return true;
      }
      return item.name.toLowerCase().includes(normalized);
    });
  }, [ingredients, searchQuery, availabilityFilter]);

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

  const kitchenLeftExtra = (
    <div className="flex items-center gap-3 min-w-0">
      <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-white/15 text-xs text-[#E2E8F0]">
        <Buildings size={15} className="text-[#60A5FA] shrink-0" aria-hidden="true" />
        <span className="font-semibold truncate">{establishmentName}</span>
        <StatusBadge variant={isOpenNow ? 'success' : 'neutral'} dot>
          {isOpenNow ? 'Abierto' : 'Cerrado'}
        </StatusBadge>
      </div>

      <nav aria-label="Navegación de cocina" className="hidden md:flex items-center gap-1.5 pl-2 border-l border-white/15">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setActiveTab('ingredients')}
          aria-current={activeTab === 'ingredients' ? 'page' : undefined}
          className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] cursor-pointer ${
            activeTab === 'ingredients'
              ? 'bg-[#2563EB] text-white'
              : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
          }`}
        >
          <Package size={15} weight={activeTab === 'ingredients' ? 'fill' : 'regular'} aria-hidden="true" />
          <span>Ingredientes</span>
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setActiveTab('recipes')}
          aria-current={activeTab === 'recipes' ? 'page' : undefined}
          className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] cursor-pointer ${
            activeTab === 'recipes'
              ? 'bg-[#2563EB] text-white'
              : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
          }`}
        >
          <CookingPot size={15} weight={activeTab === 'recipes' ? 'fill' : 'regular'} aria-hidden="true" />
          <span>Recetas</span>
        </button>
        {UPCOMING_KITCHEN_MODULES.map((item) => {
          const Icon = item.icon;
          return (
            <span
              key={item.id}
              aria-disabled="true"
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[#94A3B8] select-none"
            >
              <Icon size={14} aria-hidden="true" />
              <span>{item.label}</span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#CBD5E1]">
                {item.sprint}
              </span>
            </span>
          );
        })}
      </nav>
    </div>
  );

  const rightContent = (
    <SecondaryButton
      type="button"
      variant="ghost-dark"
      onClick={handleSignOut}
      className="!rounded-md text-xs font-semibold"
    >
      <SignOut size={16} aria-hidden="true" />
      <span>Cerrar sesión</span>
    </SecondaryButton>
  );

  const filterPills: ReadonlyArray<{ id: AvailabilityFilter; label: string; count: number }> = [
    { id: 'ALL', label: 'Todos', count: ingredients.length },
    { id: 'AVAILABLE', label: 'Disponibles', count: availableCount },
    { id: 'OUT_OF_STOCK', label: 'Sin stock', count: outOfStockCount },
  ];

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <TopBar leftExtra={kitchenLeftExtra} rightContent={rightContent} />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
        <div className="max-w-5xl mx-auto space-y-6">
          <nav
            aria-label="Navegación móvil de cocina"
            className="flex md:hidden items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white p-1.5"
          >
            <button
              type="button"
              onClick={() => setActiveTab('ingredients')}
              aria-current={activeTab === 'ingredients' ? 'page' : undefined}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'ingredients'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              }`}
            >
              <Package size={15} weight={activeTab === 'ingredients' ? 'fill' : 'regular'} aria-hidden="true" />
              <span>Ingredientes</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('recipes')}
              aria-current={activeTab === 'recipes' ? 'page' : undefined}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'recipes'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              }`}
            >
              <CookingPot size={15} weight={activeTab === 'recipes' ? 'fill' : 'regular'} aria-hidden="true" />
              <span>Recetas</span>
            </button>
          </nav>

          {activeTab === 'recipes' ? (
            <KitchenRecipesSection />
          ) : (
            <>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
                    Catálogo de ingredientes
                  </h1>
                  <p className="mt-1 text-sm text-[#475569]">
                    Disponibilidad actual en depósito · Solo lectura en tiempo real.
                  </p>
                </div>
                <SecondaryButton
                  type="button"
                  onClick={() => refetch()}
                  disabled={isFetching}
                  className="!w-auto !rounded-md self-start sm:self-auto"
                >
                  <ArrowClockwise
                    size={16}
                    className={isFetching ? 'animate-spin' : ''}
                    aria-hidden="true"
                  />
                  <span>Actualizar</span>
                </SecondaryButton>
              </div>

              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="w-full lg:max-w-md">
                  <SearchInput
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onClear={() => setSearchQuery('')}
                    placeholder="Buscar ingrediente por nombre..."
                    aria-label="Buscar ingrediente por nombre"
                    className="!rounded-md"
                  />
                </div>

                <div
                  role="group"
                  aria-label="Filtrar disponibilidad de ingredientes"
                  className="inline-flex flex-wrap self-start rounded-lg border border-[#E2E8F0] bg-white p-1"
                >
                  {filterPills.map((pill) => {
                    const active = availabilityFilter === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setAvailabilityFilter(pill.id)}
                        aria-pressed={active}
                        className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 cursor-pointer ${
                          active
                            ? 'bg-[#0F172A] text-white'
                            : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                        }`}
                      >
                        <span>{pill.label}</span>
                        <span
                          className={`font-mono tabular-nums text-[11px] ${
                            active ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                          }`}
                        >
                          ({pill.count})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

          {isLoading ? (
            <SurfaceCard className="!rounded-lg p-6">
              <div data-testid="kitchen-loading-skeleton" className="space-y-3">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-12 animate-pulse rounded-md bg-[#E2E8F0]/70 motion-reduce:animate-none"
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
                className="!rounded-md"
              />
              <div>
                <SecondaryButton type="button" onClick={() => refetch()} className="!rounded-md">
                  Reintentar
                </SecondaryButton>
              </div>
            </div>
          ) : filteredIngredients.length === 0 ? (
            <SurfaceCard className="!rounded-lg p-10 text-center">
              <Package size={36} className="mx-auto text-[#64748B]" aria-hidden="true" />
              <p className="mt-3 text-base font-semibold text-[#0F172A]">
                No hay ingredientes disponibles
              </p>
              <p className="mt-1 text-sm text-[#475569]">
                {searchQuery.trim() || availabilityFilter !== 'ALL'
                  ? 'No se encontraron ingredientes activos con los filtros aplicados.'
                  : 'El administrador todavía no habilitó ingredientes activos en este establecimiento.'}
              </p>
            </SurfaceCard>
          ) : (
            <SurfaceCard className="!rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#475569]">
                      <th className="px-5 py-3">Ingrediente</th>
                      <th className="px-5 py-3">Stock</th>
                      <th className="w-px px-5 py-3 whitespace-nowrap">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredIngredients.map((item) => {
                      const outOfStock = item.totalStock <= 0;
                      return (
                        <tr
                          key={item.id}
                          data-testid={`kitchen-ingredient-${item.id}`}
                          className="transition-[background-color] hover:bg-[#F8FAFC]"
                        >
                          <td className="px-5 py-3.5 font-medium text-[#0F172A]">{item.name}</td>
                          <td className="px-5 py-3.5 font-mono font-medium tabular-nums text-[#0F172A]">
                            <span>{formatQuantity(item.totalStock)}</span>{' '}
                            <span className="font-sans text-xs font-normal text-[#64748B]">{item.unit}</span>
                          </td>
                          <td className="w-px px-5 py-3.5 whitespace-nowrap">
                            {outOfStock ? (
                              <StatusBadge
                                variant="warning"
                                className="!bg-[#FEF2F2] !text-[#991B1B] !border-[#FECACA]"
                              >
                                Sin stock
                              </StatusBadge>
                            ) : (
                              <StatusBadge variant="success">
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
            </>
          )}
        </div>
      </main>
    </div>
  );
};
