import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ArrowCounterClockwise,
  CaretDown,
  CaretRight,
  CircleNotch,
  Package,
  PencilSimple,
  Plus,
  Scales,
  StackPlus,
  X,
} from '@phosphor-icons/react';
import { ApiError } from '../api/apiClient';
import { AlertBanner } from '../components/ui/AlertBanner';
import { FormInput } from '../components/ui/FormInput';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SearchInput } from '../components/ui/SearchInput';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import {
  AdminIngredient,
  AdminIngredientFilterStatus,
  INGREDIENT_UNITS,
  IngredientUnit,
  addIngredientBatch,
  adjustIngredientStock,
  createAdminIngredient,
  discontinueAdminIngredient,
  listAdminIngredients,
  reactivateAdminIngredient,
  updateAdminIngredient,
} from '../services/inventoryApi';

type FormMode =
  | { type: 'closed' }
  | { type: 'create' }
  | { type: 'edit'; ingredient: AdminIngredient }
  | { type: 'restock'; ingredient: AdminIngredient }
  | { type: 'adjust'; ingredient: AdminIngredient };

const STATUS_FILTERS: ReadonlyArray<{ value: AdminIngredientFilterStatus; label: string }> = [
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'DISCONTINUED', label: 'Discontinuados' },
  { value: 'ALL', label: 'Todos' },
];

function formatQuantity(value: number): string {
  return Number.isInteger(value)
    ? String(value)
    : value.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 3 });
}

function formatCurrency(value: number): string {
  return `$ ${value.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatBatchDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return parsed.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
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

export const InventoryManagementSection: React.FC = () => {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<AdminIngredientFilterStatus>('ACTIVE');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [formMode, setFormMode] = useState<FormMode>({ type: 'closed' });

  const [nameInput, setNameInput] = useState('');
  const [unitInput, setUnitInput] = useState<IngredientUnit>('kg');
  const [initialStockInput, setInitialStockInput] = useState('0');
  const [unitCostInput, setUnitCostInput] = useState('');
  const [quantityInput, setQuantityInput] = useState('');
  const [targetStockInput, setTargetStockInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const {
    data: rawIngredients,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<AdminIngredient[]>({
    queryKey: ['admin', 'ingredients', statusFilter],
    queryFn: () => listAdminIngredients(statusFilter),
    staleTime: 30_000,
  });

  const ingredients = Array.isArray(rawIngredients) ? rawIngredients : [];

  const filteredIngredients = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    if (!normalized) {
      return ingredients;
    }
    return ingredients.filter((item) => item.name.toLowerCase().includes(normalized));
  }, [ingredients, searchQuery]);

  const syncIngredientCaches = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'ingredients'] });
    queryClient.invalidateQueries({ queryKey: ['kitchen', 'ingredients'] });
  };

  const createMutation = useMutation({
    mutationFn: (payload: Parameters<typeof createAdminIngredient>[0]) =>
      createAdminIngredient(payload),
    onSuccess: (created) => {
      queryClient.setQueryData<AdminIngredient[]>(['admin', 'ingredients', statusFilter], (prev) => {
        if (!prev) {
          return statusFilter === 'DISCONTINUED' ? [] : [created];
        }
        if (statusFilter === 'DISCONTINUED') {
          return prev;
        }
        return [...prev, created].sort((a, b) => a.name.localeCompare(b.name, 'es'));
      });
      syncIngredientCaches();
      setFormMode({ type: 'closed' });
      setActionError(null);
      setActionSuccess(`Ingrediente "${created.name}" creado correctamente.`);
    },
    onError: (err) => {
      setFormError(extractApiMessage(err, 'No se pudo crear el ingrediente.'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { name: string; unit: IngredientUnit } }) =>
      updateAdminIngredient(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData<AdminIngredient[]>(['admin', 'ingredients', statusFilter], (prev) =>
        prev ? prev.map((item) => (item.id === updated.id ? updated : item)) : prev
      );
      syncIngredientCaches();
      setFormMode({ type: 'closed' });
      setActionError(null);
      setActionSuccess(`Ingrediente "${updated.name}" actualizado.`);
    },
    onError: (err) => {
      setFormError(extractApiMessage(err, 'No se pudo actualizar el ingrediente.'));
    },
  });

  const discontinueMutation = useMutation({
    mutationFn: (id: string) => discontinueAdminIngredient(id),
    onSuccess: (updated) => {
      queryClient.setQueryData<AdminIngredient[]>(['admin', 'ingredients', statusFilter], (prev) => {
        if (!prev) {
          return prev;
        }
        if (statusFilter === 'ACTIVE') {
          return prev.filter((item) => item.id !== updated.id);
        }
        return prev.map((item) => (item.id === updated.id ? updated : item));
      });
      syncIngredientCaches();
      setActionError(null);
      setActionSuccess(`Ingrediente "${updated.name}" marcado como discontinuado.`);
    },
    onError: (err) => {
      setActionError(extractApiMessage(err, 'No se pudo discontinuar el ingrediente.'));
    },
  });

  const reactivateMutation = useMutation({
    mutationFn: (id: string) => reactivateAdminIngredient(id),
    onSuccess: (updated) => {
      queryClient.setQueryData<AdminIngredient[]>(['admin', 'ingredients', statusFilter], (prev) => {
        if (!prev) {
          return prev;
        }
        if (statusFilter === 'DISCONTINUED') {
          return prev.filter((item) => item.id !== updated.id);
        }
        return prev.map((item) => (item.id === updated.id ? updated : item));
      });
      syncIngredientCaches();
      setActionError(null);
      setActionSuccess(`Ingrediente "${updated.name}" reactivado.`);
    },
    onError: (err) => {
      setActionError(extractApiMessage(err, 'No se pudo reactivar el ingrediente.'));
    },
  });

  const addBatchMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { quantity: number; unitCost: number } }) =>
      addIngredientBatch(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData<AdminIngredient[]>(['admin', 'ingredients', statusFilter], (prev) =>
        prev ? prev.map((item) => (item.id === updated.id ? updated : item)) : prev
      );
      syncIngredientCaches();
      setFormMode({ type: 'closed' });
      setActionError(null);
      setActionSuccess(`Stock ingresado para "${updated.name}".`);
    },
    onError: (err) => {
      setFormError(extractApiMessage(err, 'No se pudo ingresar el stock.'));
    },
  });

  const adjustStockMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { targetStock: number; unitCost?: number | null };
    }) => adjustIngredientStock(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData<AdminIngredient[]>(['admin', 'ingredients', statusFilter], (prev) =>
        prev ? prev.map((item) => (item.id === updated.id ? updated : item)) : prev
      );
      syncIngredientCaches();
      setFormMode({ type: 'closed' });
      setActionError(null);
      setActionSuccess(`Stock ajustado para "${updated.name}".`);
    },
    onError: (err) => {
      setFormError(extractApiMessage(err, 'No se pudo ajustar el stock.'));
    },
  });

  const openCreateForm = () => {
    setFormMode({ type: 'create' });
    setNameInput('');
    setUnitInput('kg');
    setInitialStockInput('0');
    setUnitCostInput('');
    setFormError(null);
  };

  const openEditForm = (ingredient: AdminIngredient) => {
    setFormMode({ type: 'edit', ingredient });
    setNameInput(ingredient.name);
    setUnitInput(ingredient.unit);
    setFormError(null);
  };

  const openRestockForm = (ingredient: AdminIngredient) => {
    setFormMode({ type: 'restock', ingredient });
    setQuantityInput('');
    setUnitCostInput('');
    setFormError(null);
  };

  const openAdjustForm = (ingredient: AdminIngredient) => {
    setFormMode({ type: 'adjust', ingredient });
    setTargetStockInput(String(ingredient.totalStock));
    setUnitCostInput('');
    setFormError(null);
  };

  const closeForm = () => {
    setFormMode({ type: 'closed' });
    setFormError(null);
  };

  const toggleExpanded = (ingredientId: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [ingredientId]: !prev[ingredientId],
    }));
  };

  const parsedInitialStock = Number(initialStockInput);
  const requiresInitialCost =
    formMode.type === 'create' && Number.isFinite(parsedInitialStock) && parsedInitialStock > 0;
  const parsedTargetStock = Number(targetStockInput);
  const requiresAdjustmentCost =
    formMode.type === 'adjust' &&
    Number.isFinite(parsedTargetStock) &&
    parsedTargetStock > formMode.ingredient.totalStock;

  const handleSubmitForm = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (formMode.type === 'restock') {
      const parsedQty = Number(quantityInput);
      const parsedCost = Number(unitCostInput);
      if (!quantityInput.trim() || Number.isNaN(parsedQty) || parsedQty <= 0) {
        setFormError('La cantidad a ingresar debe ser mayor a cero.');
        return;
      }
      if (!unitCostInput.trim() || Number.isNaN(parsedCost) || parsedCost <= 0) {
        setFormError('El costo unitario debe ser mayor a cero.');
        return;
      }
      addBatchMutation.mutate({
        id: formMode.ingredient.id,
        payload: { quantity: parsedQty, unitCost: parsedCost },
      });
      return;
    }

    if (formMode.type === 'adjust') {
      if (!targetStockInput.trim() || Number.isNaN(parsedTargetStock) || parsedTargetStock < 0) {
        setFormError('El stock no puede ser menor a cero.');
        return;
      }
      if (parsedTargetStock > formMode.ingredient.totalStock) {
        const parsedCost = Number(unitCostInput);
        if (!unitCostInput.trim() || Number.isNaN(parsedCost) || parsedCost <= 0) {
          setFormError('El costo unitario debe ser mayor a cero para incrementar el stock.');
          return;
        }
        adjustStockMutation.mutate({
          id: formMode.ingredient.id,
          payload: { targetStock: parsedTargetStock, unitCost: parsedCost },
        });
        return;
      }
      adjustStockMutation.mutate({
        id: formMode.ingredient.id,
        payload: { targetStock: parsedTargetStock, unitCost: null },
      });
      return;
    }

    const trimmedName = nameInput.trim();
    if (!trimmedName) {
      setFormError('El nombre del ingrediente es obligatorio.');
      return;
    }

    if (formMode.type === 'create') {
      if (Number.isNaN(parsedInitialStock) || parsedInitialStock < 0) {
        setFormError('El stock inicial no puede ser menor a cero.');
        return;
      }

      if (parsedInitialStock > 0) {
        const parsedCost = Number(unitCostInput);
        if (!unitCostInput.trim() || Number.isNaN(parsedCost) || parsedCost <= 0) {
          setFormError('El costo unitario debe ser mayor a cero cuando el stock inicial es positivo.');
          return;
        }
        createMutation.mutate({
          name: trimmedName,
          unit: unitInput,
          initialStock: parsedInitialStock,
          unitCost: parsedCost,
        });
        return;
      }

      createMutation.mutate({
        name: trimmedName,
        unit: unitInput,
        initialStock: 0,
        unitCost: null,
      });
      return;
    }

    if (formMode.type === 'edit') {
      updateMutation.mutate({
        id: formMode.ingredient.id,
        payload: {
          name: trimmedName,
          unit: unitInput,
        },
      });
    }
  };

  const isSubmitting =
    createMutation.isPending ||
    updateMutation.isPending ||
    addBatchMutation.isPending ||
    adjustStockMutation.isPending;

  return (
    <section aria-labelledby="inventory-heading" className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="inventory-heading" className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Inventario de ingredientes
          </h2>
          <p className="mt-1 text-sm text-[#475569]">
            Gestiona la materia prima del establecimiento y sus lotes cronológicos FIFO.
          </p>
        </div>
        <PrimaryButton type="button" onClick={openCreateForm}>
          <Plus size={16} weight="bold" aria-hidden="true" />
          <span>Nuevo ingrediente</span>
        </PrimaryButton>
      </div>

      {actionError && (
        <AlertBanner variant="error" message={actionError} onDismiss={() => setActionError(null)} />
      )}
      {actionSuccess && (
        <AlertBanner
          variant="success"
          role="status"
          message={actionSuccess}
          onDismiss={() => setActionSuccess(null)}
        />
      )}

      {formMode.type !== 'closed' && (
        <SurfaceCard className="p-6">
          <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <h3 className="text-base font-semibold text-[#0F172A]">
              {formMode.type === 'create'
                ? 'Nuevo ingrediente'
                : formMode.type === 'edit'
                  ? `Editar ${formMode.ingredient.name}`
                  : formMode.type === 'restock'
                    ? `Ingresar stock — ${formMode.ingredient.name}`
                    : `Ajustar stock — ${formMode.ingredient.name}`}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Cerrar formulario"
              className="rounded-lg p-1.5 text-[#475569] transition hover:bg-[#F1F5F9] hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleSubmitForm} noValidate className="space-y-4">
            {formError && <AlertBanner variant="error" message={formError} />}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(formMode.type === 'create' || formMode.type === 'edit') && (
                <>
                  <FormInput
                    id="ingredient-name"
                    label="Nombre del ingrediente"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Ej. Tomate perita"
                    required
                  />

                  <div>
                    <label
                      htmlFor="ingredient-unit"
                      className="mb-1.5 block text-sm font-medium text-[#0F172A]"
                    >
                      Unidad de medida
                    </label>
                    <select
                      id="ingredient-unit"
                      value={unitInput}
                      onChange={(e) => setUnitInput(e.target.value as IngredientUnit)}
                      disabled={formMode.type === 'edit' && formMode.ingredient.hasBatches}
                      className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] transition focus-visible:border-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:cursor-not-allowed disabled:bg-[#F1F5F9] disabled:text-[#64748B]"
                    >
                      {INGREDIENT_UNITS.map((unit) => (
                        <option key={unit.value} value={unit.value}>
                          {unit.label}
                        </option>
                      ))}
                    </select>
                    {formMode.type === 'edit' && formMode.ingredient.hasBatches && (
                      <p className="mt-1 text-xs text-[#64748B]">
                        La unidad queda bloqueada porque el ingrediente ya tiene lotes registrados.
                      </p>
                    )}
                  </div>
                </>
              )}

              {formMode.type === 'create' && (
                <>
                  <FormInput
                    id="ingredient-initial-stock"
                    label="Stock inicial"
                    type="number"
                    step="0.001"
                    min="0"
                    value={initialStockInput}
                    onChange={(e) => setInitialStockInput(e.target.value)}
                    className="font-mono tabular-nums"
                  />

                  {requiresInitialCost && (
                    <FormInput
                      id="ingredient-unit-cost"
                      label="Costo unitario ($)"
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={unitCostInput}
                      onChange={(e) => setUnitCostInput(e.target.value)}
                      placeholder="Ej. 1000.00"
                      className="font-mono tabular-nums"
                    />
                  )}
                </>
              )}

              {formMode.type === 'restock' && (
                <>
                  <FormInput
                    id="restock-quantity"
                    label={`Cantidad a ingresar (${formMode.ingredient.unit})`}
                    type="number"
                    step="0.001"
                    min="0.001"
                    value={quantityInput}
                    onChange={(e) => setQuantityInput(e.target.value)}
                    placeholder="Ej. 10"
                    className="font-mono tabular-nums"
                  />

                  <FormInput
                    id="restock-unit-cost"
                    label="Costo unitario ($)"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={unitCostInput}
                    onChange={(e) => setUnitCostInput(e.target.value)}
                    placeholder="Ej. 1400.00"
                    className="font-mono tabular-nums"
                  />
                </>
              )}

              {formMode.type === 'adjust' && (
                <>
                  <FormInput
                    id="adjust-target-stock"
                    label={`Nuevo stock total (${formMode.ingredient.unit})`}
                    type="number"
                    step="0.001"
                    min="0"
                    value={targetStockInput}
                    onChange={(e) => setTargetStockInput(e.target.value)}
                    className="font-mono tabular-nums"
                  />

                  {requiresAdjustmentCost && (
                    <FormInput
                      id="adjust-unit-cost"
                      label="Costo unitario de la diferencia ($)"
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={unitCostInput}
                      onChange={(e) => setUnitCostInput(e.target.value)}
                      placeholder="Ej. 1500.00"
                      className="font-mono tabular-nums"
                    />
                  )}
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <SecondaryButton type="button" onClick={closeForm}>
                Cancelar
              </SecondaryButton>
              <PrimaryButton type="submit" disabled={isSubmitting}>
                {isSubmitting && <CircleNotch size={16} className="animate-spin" aria-hidden="true" />}
                <span>
                  {formMode.type === 'create'
                    ? 'Guardar ingrediente'
                    : formMode.type === 'edit'
                      ? 'Guardar cambios'
                      : formMode.type === 'restock'
                        ? 'Confirmar ingreso'
                        : 'Confirmar ajuste'}
                </span>
              </PrimaryButton>
            </div>
          </form>
        </SurfaceCard>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-xs">
          <SearchInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClear={() => setSearchQuery('')}
            placeholder="Buscar ingrediente por nombre..."
            aria-label="Buscar ingrediente por nombre"
          />
        </div>

        <div
          role="group"
          aria-label="Filtrar ingredientes por estado"
          className="inline-flex rounded-xl border border-[#E2E8F0] bg-white p-1"
        >
          {STATUS_FILTERS.map((filter) => {
            const active = statusFilter === filter.value;
            return (
              <button
                key={filter.value}
                type="button"
                onClick={() => setStatusFilter(filter.value)}
                aria-pressed={active}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 ${
                  active
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <SurfaceCard className="p-6">
          <div data-testid="inventory-loading-skeleton" className="space-y-3">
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
            message={extractApiMessage(error, 'No pudimos cargar el inventario de ingredientes.')}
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
            No hay ingredientes para mostrar
          </p>
          <p className="mt-1 text-sm text-[#475569]">
            {searchQuery.trim()
              ? 'Prueba con otro término de búsqueda o cambia el filtro de estado.'
              : 'Agrega tu primer ingrediente para comenzar a registrar lotes FIFO.'}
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
                  <th className="px-4 py-3 text-right">Stock total</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredIngredients.map((item) => {
                  const isExpanded = Boolean(expandedIds[item.id]);
                  const isActive = item.status === 'ACTIVE';
                  return (
                    <React.Fragment key={item.id}>
                      <tr
                        data-testid={`ingredient-row-${item.id}`}
                        className="transition hover:bg-[#F8FAFC]/80"
                      >
                        <td className="px-4 py-3.5 font-medium text-[#0F172A]">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleExpanded(item.id)}
                              aria-expanded={isExpanded}
                              aria-label={`Ver lotes de ${item.name}`}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#475569] transition hover:bg-[#E2E8F0]/60 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                            >
                              {isExpanded ? (
                                <CaretDown size={14} aria-hidden="true" />
                              ) : (
                                <CaretRight size={14} aria-hidden="true" />
                              )}
                              <span>Ver lotes</span>
                            </button>
                            <span>{item.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[#475569]">{item.unit}</td>
                        <td className="px-4 py-3.5 text-right font-mono font-medium tabular-nums text-[#0F172A]">
                          {formatQuantity(item.totalStock)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge variant={isActive ? 'success' : 'neutral'}>
                            {isActive ? 'Activo' : 'Discontinuado'}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <SecondaryButton
                              type="button"
                              onClick={() => openRestockForm(item)}
                              disabled={!isActive}
                              aria-label={`Ingresar stock para ${item.name}`}
                              className="px-2.5 py-1.5 text-xs"
                            >
                              <StackPlus size={14} aria-hidden="true" />
                              <span>Ingresar stock</span>
                            </SecondaryButton>

                            <SecondaryButton
                              type="button"
                              onClick={() => openAdjustForm(item)}
                              disabled={!isActive}
                              aria-label={`Ajustar stock de ${item.name}`}
                              className="px-2.5 py-1.5 text-xs"
                            >
                              <Scales size={14} aria-hidden="true" />
                              <span>Ajustar stock</span>
                            </SecondaryButton>

                            <SecondaryButton
                              type="button"
                              onClick={() => openEditForm(item)}
                              aria-label={`Editar ${item.name}`}
                              className="px-2.5 py-1.5 text-xs"
                            >
                              <PencilSimple size={14} aria-hidden="true" />
                              <span>Editar</span>
                            </SecondaryButton>

                            {isActive ? (
                              <SecondaryButton
                                type="button"
                                onClick={() => discontinueMutation.mutate(item.id)}
                                disabled={discontinueMutation.isPending}
                                aria-label={`Discontinuar ${item.name}`}
                                className="px-2.5 py-1.5 text-xs"
                              >
                                <Archive size={14} aria-hidden="true" />
                                <span>Discontinuar</span>
                              </SecondaryButton>
                            ) : (
                              <SecondaryButton
                                type="button"
                                onClick={() => reactivateMutation.mutate(item.id)}
                                disabled={reactivateMutation.isPending}
                                aria-label={`Reactivar ${item.name}`}
                                className="px-2.5 py-1.5 text-xs"
                              >
                                <ArrowCounterClockwise size={14} aria-hidden="true" />
                                <span>Reactivar</span>
                              </SecondaryButton>
                            )}
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr
                          data-testid={`ingredient-batches-${item.id}`}
                          className="bg-[#F8FAFC]"
                        >
                          <td colSpan={5} className="px-6 py-4">
                            {item.batches.length === 0 ? (
                              <p className="text-xs text-[#64748B]">
                                Este ingrediente todavía no tiene lotes registrados.
                              </p>
                            ) : (
                              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
                                <table className="w-full border-collapse text-left text-xs">
                                  <thead>
                                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] font-semibold uppercase tracking-wide text-[#475569]">
                                      <th className="px-3 py-2">Fecha de ingreso (FIFO)</th>
                                      <th className="px-3 py-2 text-right">Cantidad inicial</th>
                                      <th className="px-3 py-2 text-right">Restante</th>
                                      <th className="px-3 py-2 text-right">Costo unitario</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#E2E8F0]">
                                    {item.batches.map((batch) => (
                                      <tr key={batch.id}>
                                        <td className="px-3 py-2 font-mono tabular-nums text-[#475569]">
                                          {formatBatchDate(batch.createdAt)}
                                        </td>
                                        <td className="px-3 py-2 text-right font-mono tabular-nums text-[#0F172A]">
                                          {formatQuantity(batch.initialQuantity)} {item.unit}
                                        </td>
                                        <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-[#0F172A]">
                                          {formatQuantity(batch.remainingQuantity)} {item.unit}
                                        </td>
                                        <td className="px-3 py-2 text-right font-mono tabular-nums text-[#0F172A]">
                                          {formatCurrency(batch.unitCost)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SurfaceCard>
      )}
    </section>
  );
};
