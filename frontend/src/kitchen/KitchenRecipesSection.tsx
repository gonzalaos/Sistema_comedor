import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowClockwise,
  CookingPot,
  Eye,
  ImageSquare,
  PencilSimple,
  Plus,
  Trash,
  WarningCircle,
} from '@phosphor-icons/react';
import { ApiError, resolveMediaUrl } from '../api/apiClient';
import { AlertBanner } from '../components/ui/AlertBanner';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SearchInput } from '../components/ui/SearchInput';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import {
  deleteKitchenDish,
  getKitchenDish,
  KitchenDishDetail,
  KitchenDishSummary,
  listKitchenDishes,
} from '../services/dishApi';
import { DishRecipeWizard } from './DishRecipeWizard';
import { DishReadOnlyDetail } from './DishReadOnlyDetail';

type StatusFilter = 'ALL' | 'DRAFT' | 'PENDING_REVIEW';

function extractErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.message) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export const KitchenRecipesSection: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [activeView, setActiveView] = useState<'list' | 'wizard' | 'readonly'>('list');
  const [selectedDish, setSelectedDish] = useState<KitchenDishDetail | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isOpeningDish, setIsOpeningDish] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    data: rawDishes,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery<KitchenDishSummary[]>({
    queryKey: ['kitchen', 'dishes'],
    queryFn: () => listKitchenDishes(),
    staleTime: 0,
  });

  const dishes = Array.isArray(rawDishes) ? rawDishes : [];

  const draftCount = useMemo(
    () => dishes.filter((item) => item.status === 'DRAFT').length,
    [dishes]
  );
  const pendingCount = useMemo(
    () => dishes.filter((item) => item.status === 'PENDING_REVIEW').length,
    [dishes]
  );

  const filteredDishes = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    return dishes.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false;
      }
      if (!normalized) {
        return true;
      }
      return item.name.toLowerCase().includes(normalized);
    });
  }, [dishes, searchQuery, statusFilter]);

  const handleCreateNew = () => {
    setActionError(null);
    setSelectedDish(null);
    setActiveView('wizard');
  };

  const handleOpenDish = async (dishId: string) => {
    setActionError(null);
    setIsOpeningDish(true);
    try {
      const detail = await getKitchenDish(dishId);
      setSelectedDish(detail);
      setActiveView(detail.status === 'DRAFT' ? 'wizard' : 'readonly');
    } catch (err) {
      setActionError(extractErrorMessage(err, 'No pudimos cargar el detalle de la receta.'));
    } finally {
      setIsOpeningDish(false);
    }
  };

  const handleConfirmDelete = async (dishId: string) => {
    setActionError(null);
    setIsDeleting(true);
    try {
      await deleteKitchenDish(dishId);
      setConfirmDeleteId(null);
      await queryClient.invalidateQueries({ queryKey: ['kitchen', 'dishes'] });
    } catch (err) {
      setActionError(extractErrorMessage(err, 'No pudimos eliminar el borrador.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDishUpdated = (updated: KitchenDishDetail) => {
    setSelectedDish(updated);
    if (updated.status !== 'DRAFT') {
      setActiveView('readonly');
    }
  };

  if (activeView === 'readonly' && selectedDish) {
    return (
      <DishReadOnlyDetail
        dish={selectedDish}
        onBack={() => {
          setActiveView('list');
          setSelectedDish(null);
          queryClient.invalidateQueries({ queryKey: ['kitchen', 'dishes'] });
        }}
      />
    );
  }

  if (activeView === 'wizard') {
    return (
      <DishRecipeWizard
        initialDish={selectedDish}
        onBack={() => {
          setActiveView('list');
          setSelectedDish(null);
          queryClient.invalidateQueries({ queryKey: ['kitchen', 'dishes'] });
        }}
        onDishUpdated={handleDishUpdated}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Recetas y fichas de platos
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Creá borradores, asigná ingredientes en su unidad base y envialos a revisión.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <SecondaryButton
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="!w-auto !rounded-md"
          >
            <ArrowClockwise size={16} className={isFetching ? 'animate-spin' : ''} aria-hidden="true" />
            <span>Actualizar</span>
          </SecondaryButton>
          <PrimaryButton type="button" onClick={handleCreateNew} className="!w-auto !rounded-md px-4">
            <Plus size={16} weight="bold" aria-hidden="true" />
            <span>Nueva receta</span>
          </PrimaryButton>
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="w-full lg:max-w-md">
          <SearchInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClear={() => setSearchQuery('')}
            placeholder="Buscar receta por nombre..."
            aria-label="Buscar receta por nombre"
            className="!rounded-md"
          />
        </div>

        <div
          className="inline-flex flex-wrap self-start rounded-lg border border-[#E2E8F0] bg-white p-1"
          role="group"
          aria-label="Filtrar recetas por estado"
        >
          {(
            [
              { id: 'ALL', label: 'Todos', count: dishes.length },
              { id: 'DRAFT', label: 'Borrador', count: draftCount },
              { id: 'PENDING_REVIEW', label: 'Pendiente de revisión', count: pendingCount },
            ] as const
          ).map((pill) => {
            const active = statusFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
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

      {actionError && (
        <div className="fixed bottom-5 right-5 z-50 !m-0 w-[calc(100%-2.5rem)] max-w-sm space-y-2">
          <div className="shadow-lg rounded-xl">
            <AlertBanner
              variant="error"
              message={actionError}
              onDismiss={() => setActionError(null)}
            />
          </div>
        </div>
      )}

      {isError && (
        <AlertBanner
          variant="error"
          message={extractErrorMessage(error, 'No pudimos obtener las recetas del establecimiento.')}
        />
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3" aria-busy="true">
          {[1, 2, 3, 4].map((skeleton) => (
            <div
              key={skeleton}
              className="h-28 rounded-lg border border-[#E2E8F0] bg-white p-4 animate-pulse"
            />
          ))}
        </div>
      ) : filteredDishes.length === 0 ? (
        <SurfaceCard className="!rounded-lg p-8 text-center">
          <CookingPot size={32} className="mx-auto mb-2 text-[#94A3B8]" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#0F172A]">
            {dishes.length === 0
              ? 'Todavía no hay recetas cargadas en este establecimiento.'
              : 'No encontramos recetas que coincidan con tu búsqueda o filtro.'}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {dishes.length === 0
              ? 'Creá la primera ficha base en borrador para empezar a armar el menú.'
              : 'Probá limpiar el buscador o cambiar el filtro de estado.'}
          </p>
        </SurfaceCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredDishes.map((dish) => {
            const thumbUrl = resolveMediaUrl(dish.photoUrl);
            const isDraft = dish.status === 'DRAFT';
            const isConfirming = confirmDeleteId === dish.id;

            return (
              <SurfaceCard key={dish.id} className="!rounded-lg p-4 flex flex-col justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-center">
                    {thumbUrl ? (
                      <img src={thumbUrl} alt={dish.name} className="h-full w-full object-cover" />
                    ) : (
                      <ImageSquare size={22} className="text-[#94A3B8]" aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[#0F172A] truncate">{dish.name}</h3>
                      <StatusBadge variant={isDraft ? 'warning' : 'neutral'}>
                        {isDraft ? 'Borrador' : 'Pendiente de revisión'}
                      </StatusBadge>
                    </div>
                    <p className="text-xs text-[#475569] line-clamp-2">{dish.description}</p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#64748B]">
                      <span className="font-mono tabular-nums">
                        {dish.ingredientCount} {dish.ingredientCount === 1 ? 'ingrediente' : 'ingredientes'}
                      </span>
                      {dish.hasDiscontinuedIngredients && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#DC2626]">
                          <WarningCircle size={13} aria-hidden="true" />
                          Ingrediente discontinuado
                        </span>
                      )}
                      {!dish.hasDiscontinuedIngredients && dish.hasOutOfStockIngredients && (
                        <span className="font-medium text-[#B45309]">Con ingredientes sin stock</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#F1F5F9]">
                  {isDraft ? (
                    isConfirming ? (
                      <div className="grid grid-cols-2 gap-2">
                        <SecondaryButton
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={isDeleting}
                          className="w-full !rounded-md px-3 py-1.5 text-xs"
                        >
                          Cancelar
                        </SecondaryButton>
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(dish.id)}
                          disabled={isDeleting}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B91C1C] cursor-pointer disabled:opacity-60"
                        >
                          Confirmar eliminación
                        </button>
                      </div>
                    ) : (
                      <>
                        <SecondaryButton
                          type="button"
                          onClick={() => setConfirmDeleteId(dish.id)}
                          aria-label={`Eliminar borrador ${dish.name}`}
                          className="!w-auto !rounded-md px-3 py-1.5 text-xs hover:!border-[#FECACA] hover:!bg-[#FEF2F2] hover:!text-[#DC2626]"
                        >
                          <Trash size={14} aria-hidden="true" />
                          <span>Eliminar borrador</span>
                        </SecondaryButton>
                        <PrimaryButton
                          type="button"
                          onClick={() => handleOpenDish(dish.id)}
                          disabled={isOpeningDish}
                          className="!w-auto !rounded-md px-3 py-1.5 text-xs"
                        >
                          <PencilSimple size={14} aria-hidden="true" />
                          <span>Editar borrador</span>
                        </PrimaryButton>
                      </>
                    )
                  ) : (
                    <SecondaryButton
                      type="button"
                      onClick={() => handleOpenDish(dish.id)}
                      disabled={isOpeningDish}
                      className="!w-auto !rounded-md px-3 py-1.5 text-xs"
                    >
                      <Eye size={14} aria-hidden="true" />
                      <span>Ver ficha</span>
                    </SecondaryButton>
                  )}
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
