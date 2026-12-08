import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ArrowClockwise,
  ArrowCounterClockwise,
  CaretDown,
  ListBullets,
  Package,
  PencilSimple,
  Plus,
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
  | { type: 'stock'; ingredient: AdminIngredient };

type StockOperation = 'ADD' | 'SUBTRACT';

type FieldErrors = Partial<
  Record<'name' | 'unit' | 'initialStock' | 'unitCost' | 'quantity', string>
>;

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
  const [batchesModalIngredientId, setBatchesModalIngredientId] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<FormMode>({ type: 'closed' });

  const [nameInput, setNameInput] = useState('');
  const [unitInput, setUnitInput] = useState<IngredientUnit>('kg');
  const [initialStockInput, setInitialStockInput] = useState('0');
  const [unitCostInput, setUnitCostInput] = useState('');
  const [quantityInput, setQuantityInput] = useState('');
  const [stockOperation, setStockOperation] = useState<StockOperation>('ADD');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!actionSuccess) {
      return;
    }
    const timer = window.setTimeout(() => setActionSuccess(null), 4000);
    return () => window.clearTimeout(timer);
  }, [actionSuccess]);

  useEffect(() => {
    if (!actionError) {
      return;
    }
    const timer = window.setTimeout(() => setActionError(null), 4000);
    return () => window.clearTimeout(timer);
  }, [actionError]);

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

  const batchesModalIngredient = useMemo(
    () => ingredients.find((item) => item.id === batchesModalIngredientId) ?? null,
    [ingredients, batchesModalIngredientId]
  );

  const syncIngredientCaches = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'ingredients'] });
    queryClient.invalidateQueries({ queryKey: ['kitchen', 'ingredients'] });
  };

  const applyFormMutationError = (err: unknown, fallback: string) => {
    if (err instanceof ApiError) {
      const mapped: FieldErrors = {};
      if (err.fieldErrors) {
        for (const [key, msg] of Object.entries(err.fieldErrors)) {
          if (
            key === 'name' ||
            key === 'unit' ||
            key === 'initialStock' ||
            key === 'unitCost' ||
            key === 'quantity'
          ) {
            mapped[key] = msg;
          }
        }
      }
      setFieldErrors(mapped);
      setFormError(Object.keys(mapped).length > 0 ? null : err.message || fallback);
      return;
    }
    setFieldErrors({});
    setFormError(extractApiMessage(err, fallback));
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
      applyFormMutationError(err, 'No se pudo crear el ingrediente.');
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
      applyFormMutationError(err, 'No se pudo actualizar el ingrediente.');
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
      applyFormMutationError(err, 'No se pudo ingresar el stock.');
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
      applyFormMutationError(err, 'No se pudo ajustar el stock.');
    },
  });

  const openCreateForm = () => {
    setFormMode({ type: 'create' });
    setNameInput('');
    setUnitInput('kg');
    setInitialStockInput('0');
    setUnitCostInput('');
    setFieldErrors({});
    setFormError(null);
  };

  const openEditForm = (ingredient: AdminIngredient) => {
    setFormMode({ type: 'edit', ingredient });
    setNameInput(ingredient.name);
    setUnitInput(ingredient.unit);
    setFieldErrors({});
    setFormError(null);
  };

  const openStockForm = (ingredient: AdminIngredient) => {
    setFormMode({ type: 'stock', ingredient });
    setStockOperation('ADD');
    setQuantityInput('');
    setUnitCostInput('');
    setFieldErrors({});
    setFormError(null);
  };

  const closeForm = () => {
    setFormMode({ type: 'closed' });
    setFieldErrors({});
    setFormError(null);
  };

  const parsedInitialStock = Number(initialStockInput);
  const requiresInitialCost =
    formMode.type === 'create' && Number.isFinite(parsedInitialStock) && parsedInitialStock > 0;
  const parsedStockQty = Number(quantityInput);
  const hasValidStockQty =
    formMode.type === 'stock' &&
    quantityInput.trim().length > 0 &&
    Number.isFinite(parsedStockQty) &&
    parsedStockQty > 0;
  const liveResultingStock =
    formMode.type === 'stock'
      ? stockOperation === 'ADD'
        ? Number((formMode.ingredient.totalStock + (hasValidStockQty ? parsedStockQty : 0)).toFixed(3))
        : Math.max(0, Number((formMode.ingredient.totalStock - (hasValidStockQty ? parsedStockQty : 0)).toFixed(3)))
      : 0;

  const handleSubmitForm = (event: React.FormEvent) => {
    event.preventDefault();
    const errors: FieldErrors = {};

    if (formMode.type === 'stock') {
      const parsedQty = Number(quantityInput);
      const parsedCost = Number(unitCostInput);
      if (!quantityInput.trim() || Number.isNaN(parsedQty) || parsedQty <= 0) {
        errors.quantity =
          stockOperation === 'ADD'
            ? 'La cantidad a ingresar debe ser mayor a cero.'
            : 'La cantidad a descontar debe ser mayor a cero.';
      }
      if (stockOperation === 'ADD') {
        if (!unitCostInput.trim() || Number.isNaN(parsedCost) || parsedCost <= 0) {
          errors.unitCost = 'El costo debe ser mayor a cero.';
        }
      } else if (!errors.quantity && parsedQty > formMode.ingredient.totalStock) {
        errors.quantity = 'No puedes descontar más que el stock actual.';
      }

      setFieldErrors(errors);
      setFormError(null);
      if (Object.keys(errors).length > 0) {
        return;
      }

      if (stockOperation === 'ADD') {
        addBatchMutation.mutate({
          id: formMode.ingredient.id,
          payload: { quantity: parsedQty, unitCost: parsedCost },
        });
      } else {
        adjustStockMutation.mutate({
          id: formMode.ingredient.id,
          payload: {
            targetStock: Number((formMode.ingredient.totalStock - parsedQty).toFixed(3)),
            unitCost: null,
          },
        });
      }
      return;
    }

    const trimmedName = nameInput.trim();
    if (!trimmedName) {
      errors.name = 'El nombre del ingrediente es obligatorio.';
    }

    if (formMode.type === 'create') {
      const parsedCost = Number(unitCostInput);
      if (Number.isNaN(parsedInitialStock) || parsedInitialStock < 0) {
        errors.initialStock = 'El stock inicial no puede ser menor a cero.';
      } else if (parsedInitialStock > 0) {
        if (!unitCostInput.trim() || Number.isNaN(parsedCost) || parsedCost <= 0) {
          errors.unitCost = 'El costo debe ser mayor a cero cuando el stock inicial es positivo.';
        }
      }

      setFieldErrors(errors);
      setFormError(null);
      if (Object.keys(errors).length > 0) {
        return;
      }

      createMutation.mutate({
        name: trimmedName,
        unit: unitInput,
        initialStock: parsedInitialStock > 0 ? parsedInitialStock : 0,
        unitCost: parsedInitialStock > 0 ? parsedCost : null,
      });
      return;
    }

    if (formMode.type === 'edit') {
      setFieldErrors(errors);
      setFormError(null);
      if (Object.keys(errors).length > 0) {
        return;
      }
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
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center flex-1 min-w-0">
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
            className="inline-flex self-start rounded-xl border border-[#E2E8F0] bg-white p-1"
          >
            {STATUS_FILTERS.map((filter) => {
              const active = statusFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setStatusFilter(filter.value)}
                  aria-pressed={active}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 cursor-pointer ${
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

        <PrimaryButton
          type="button"
          fullWidth={false}
          onClick={openCreateForm}
          className="px-4 gap-2 self-start lg:self-auto"
        >
          <Plus size={16} weight="bold" aria-hidden="true" />
          <span>Nuevo ingrediente</span>
        </PrimaryButton>
      </div>

      {formMode.type !== 'closed' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="inventory-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 backdrop-blur-[1px] p-4"
          >
            <div className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl shadow-xl">
              <SurfaceCard className="p-6">
                <form onSubmit={handleSubmitForm} noValidate className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 id="inventory-modal-title" className="text-base font-bold text-[#0F172A]">
                      {formMode.type === 'create'
                        ? 'Nuevo ingrediente'
                        : formMode.type === 'edit'
                          ? `Editar ${formMode.ingredient.name}`
                          : `Stock — ${formMode.ingredient.name}`}
                    </h2>
                    <button
                      type="button"
                      onClick={closeForm}
                      disabled={isSubmitting}
                      aria-label="Cerrar formulario"
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#475569] hover:bg-[#F1F5F9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <X size={18} aria-hidden="true" />
                    </button>
                  </div>

                  {formError && <AlertBanner variant="error" message={formError} />}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {(formMode.type === 'create' || formMode.type === 'edit') && (
                      <>
                        <FormInput
                          id="ingredient-name"
                          label="Nombre del ingrediente"
                          value={nameInput}
                          error={fieldErrors.name}
                          onChange={(e) => {
                            setNameInput(e.target.value);
                            if (fieldErrors.name) {
                              setFieldErrors((prev) => ({ ...prev, name: undefined }));
                            }
                          }}
                          placeholder="Ej. Tomate perita"
                          required
                        />

                        <div>
                          <label
                            htmlFor="ingredient-unit"
                            className="block text-xs font-semibold text-[#334155] mb-1.5"
                          >
                            Unidad de medida
                          </label>
                          <div className="relative">
                            <select
                              id="ingredient-unit"
                              value={unitInput}
                              aria-invalid={Boolean(fieldErrors.unit)}
                              aria-describedby={fieldErrors.unit ? 'ingredient-unit-error' : undefined}
                              onChange={(e) => {
                                setUnitInput(e.target.value as IngredientUnit);
                                if (fieldErrors.unit) {
                                  setFieldErrors((prev) => ({ ...prev, unit: undefined }));
                                }
                              }}
                              disabled={formMode.type === 'edit' && formMode.ingredient.hasBatches}
                              className={`min-h-[44px] w-full appearance-none pl-3.5 pr-10 py-2.5 rounded-xl border bg-[#F8FAFC] text-sm text-[#0F172A] focus:outline-none focus:bg-white transition duration-150 disabled:cursor-not-allowed disabled:bg-[#F1F5F9] disabled:text-[#64748B] cursor-pointer ${
                                fieldErrors.unit
                                  ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626]'
                                  : 'border-[#CBD5E1] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]'
                              }`}
                            >
                              {INGREDIENT_UNITS.map((unit) => (
                                <option key={unit.value} value={unit.value}>
                                  {unit.label}
                                </option>
                              ))}
                            </select>
                            <CaretDown
                              size={14}
                              weight="bold"
                              className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#475569]"
                              aria-hidden="true"
                            />
                          </div>
                          {fieldErrors.unit && (
                            <p id="ingredient-unit-error" role="alert" className="mt-1.5 text-xs text-[#DC2626] font-medium">
                              {fieldErrors.unit}
                            </p>
                          )}
                          {formMode.type === 'edit' && formMode.ingredient.hasBatches && (
                            <p className="mt-1.5 text-xs text-[#64748B]">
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
                          error={fieldErrors.initialStock}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            setInitialStockInput(nextVal);
                            const nextParsed = Number(nextVal);
                            if (fieldErrors.initialStock || (fieldErrors.unitCost && (!Number.isFinite(nextParsed) || nextParsed <= 0))) {
                              setFieldErrors((prev) => ({
                                ...prev,
                                initialStock: undefined,
                                unitCost: !Number.isFinite(nextParsed) || nextParsed <= 0 ? undefined : prev.unitCost,
                              }));
                            }
                          }}
                          className="min-h-[42px] !text-[13px] font-mono tabular-nums"
                        />

                        <FormInput
                          id="ingredient-unit-cost"
                          label={`Costo por ${unitInput} ($)`}
                          type="number"
                          step="0.01"
                          min="0.01"
                          disabled={!requiresInitialCost}
                          value={requiresInitialCost ? unitCostInput : ''}
                          error={requiresInitialCost ? fieldErrors.unitCost : undefined}
                          onChange={(e) => {
                            setUnitCostInput(e.target.value);
                            if (fieldErrors.unitCost) {
                              setFieldErrors((prev) => ({ ...prev, unitCost: undefined }));
                            }
                          }}
                          placeholder={requiresInitialCost ? 'Ej. 1000.00' : 'Requiere stock inicial > 0'}
                          className="min-h-[42px] !text-[13px] font-mono tabular-nums disabled:cursor-not-allowed disabled:bg-[#F1F5F9] disabled:text-[#64748B]"
                        />
                      </>
                    )}

                    {formMode.type === 'stock' && (
                      <>
                        <div className="sm:col-span-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div
                            role="group"
                            aria-label="Tipo de movimiento de stock"
                            className="inline-flex self-start rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setStockOperation('ADD');
                                setFieldErrors({});
                                setFormError(null);
                              }}
                              aria-pressed={stockOperation === 'ADD'}
                              className={`min-h-[34px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 cursor-pointer ${
                                stockOperation === 'ADD'
                                  ? 'bg-[#0F172A] text-white'
                                  : 'text-[#475569] hover:bg-white hover:text-[#0F172A]'
                              }`}
                            >
                              Ingresar
                            </button>
                            <button
                              type="button"
                              disabled={formMode.ingredient.totalStock <= 0}
                              onClick={() => {
                                setStockOperation('SUBTRACT');
                                setUnitCostInput('');
                                setFieldErrors({});
                                setFormError(null);
                              }}
                              aria-pressed={stockOperation === 'SUBTRACT'}
                              className={`min-h-[34px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                                stockOperation === 'SUBTRACT'
                                  ? 'bg-[#0F172A] text-white'
                                  : 'text-[#475569] hover:bg-white hover:text-[#0F172A]'
                              }`}
                            >
                              Descontar
                            </button>
                          </div>

                          <p className="text-xs text-[#475569]">
                            Stock actual:{' '}
                            <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                              {formatQuantity(formMode.ingredient.totalStock)}
                            </span>{' '}
                            {formMode.ingredient.unit}
                            {' · '}
                            Resultante:{' '}
                            <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                              {formatQuantity(liveResultingStock)}
                            </span>{' '}
                            {formMode.ingredient.unit}
                          </p>
                        </div>

                        <FormInput
                          id="stock-quantity"
                          label={
                            stockOperation === 'ADD'
                              ? `Cantidad a ingresar (${formMode.ingredient.unit})`
                              : `Cantidad a descontar (${formMode.ingredient.unit})`
                          }
                          type="number"
                          step="0.001"
                          min="0.001"
                          value={quantityInput}
                          error={fieldErrors.quantity}
                          onChange={(e) => {
                            setQuantityInput(e.target.value);
                            if (fieldErrors.quantity) {
                              setFieldErrors((prev) => ({ ...prev, quantity: undefined }));
                            }
                          }}
                          placeholder={stockOperation === 'ADD' ? 'Ej. 10' : 'Ej. 2'}
                          className="min-h-[42px] !text-[13px] font-mono tabular-nums"
                        />

                        <FormInput
                          id="stock-unit-cost"
                          label={`Costo por ${formMode.ingredient.unit} ($)`}
                          type="number"
                          step="0.01"
                          min="0.01"
                          disabled={stockOperation === 'SUBTRACT'}
                          value={stockOperation === 'ADD' ? unitCostInput : ''}
                          error={stockOperation === 'ADD' ? fieldErrors.unitCost : undefined}
                          onChange={(e) => {
                            setUnitCostInput(e.target.value);
                            if (fieldErrors.unitCost) {
                              setFieldErrors((prev) => ({ ...prev, unitCost: undefined }));
                            }
                          }}
                          placeholder={stockOperation === 'ADD' ? 'Ej. 1400.00' : 'No aplica al descontar'}
                          className="min-h-[42px] !text-[13px] font-mono tabular-nums disabled:cursor-not-allowed disabled:bg-[#F1F5F9] disabled:text-[#64748B]"
                        />
                      </>
                    )}
                  </div>

                  <div className="flex justify-end pt-2">
                    <PrimaryButton
                      type="submit"
                      fullWidth={false}
                      isLoading={isSubmitting}
                      className="px-5"
                    >
                      <span>
                        {formMode.type === 'create'
                          ? 'Guardar ingrediente'
                          : formMode.type === 'edit'
                            ? 'Guardar cambios'
                            : stockOperation === 'ADD'
                              ? 'Confirmar ingreso'
                              : 'Confirmar descuento'}
                      </span>
                    </PrimaryButton>
                  </div>
                </form>
              </SurfaceCard>
            </div>
          </div>,
          document.body
        )}

      {(actionError || actionSuccess) && (
        <div className="fixed bottom-5 right-5 z-50 !m-0 w-[calc(100%-2.5rem)] max-w-sm space-y-2">
          {actionError && (
            <div className="shadow-lg rounded-xl">
              <AlertBanner
                variant="error"
                message={actionError}
                onDismiss={() => setActionError(null)}
              />
            </div>
          )}
          {actionSuccess && (
            <div className="shadow-lg rounded-xl">
              <AlertBanner
                variant="success"
                role="status"
                message={actionSuccess}
                onDismiss={() => setActionSuccess(null)}
              />
            </div>
          )}
        </div>
      )}

      {isLoading ? (
        <SurfaceCard className="p-6">
          <div data-testid="inventory-loading-skeleton" className="space-y-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-12 animate-pulse rounded-xl bg-[#E2E8F0] motion-reduce:animate-none"
              />
            ))}
          </div>
        </SurfaceCard>
      ) : isError ? (
        <SurfaceCard className="p-6 space-y-4">
          <AlertBanner
            variant="error"
            message={extractApiMessage(error, 'No pudimos cargar el inventario de ingredientes.')}
          />
          <div>
            <SecondaryButton type="button" onClick={() => refetch()}>
              <ArrowClockwise size={16} aria-hidden="true" />
              <span>Reintentar</span>
            </SecondaryButton>
          </div>
        </SurfaceCard>
      ) : filteredIngredients.length === 0 ? (
        <SurfaceCard className="p-8 text-center space-y-2">
          <Package size={32} className="mx-auto text-[#64748B]" aria-hidden="true" />
          <p className="text-sm font-medium text-[#0F172A]">
            No hay ingredientes para mostrar
          </p>
          <p className="text-xs text-[#475569]">
            {searchQuery.trim()
              ? 'Prueba con otro término de búsqueda o cambia el filtro de estado.'
              : 'Agrega tu primer ingrediente para comenzar a registrar lotes FIFO.'}
          </p>
        </SurfaceCard>
      ) : (
        <SurfaceCard className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#475569]">
                <th scope="col" className="py-3.5 px-4 sm:px-5 whitespace-nowrap">Ingrediente</th>
                <th scope="col" className="py-3.5 px-4 sm:px-5 whitespace-nowrap">Stock total</th>
                <th scope="col" className="py-3.5 px-4 sm:px-5 whitespace-nowrap">Estado</th>
                <th scope="col" className="w-px py-3.5 px-4 sm:px-5 text-center whitespace-nowrap">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {filteredIngredients.map((item) => {
                const isActive = item.status === 'ACTIVE';
                return (
                  <tr
                    key={item.id}
                    data-testid={`ingredient-row-${item.id}`}
                    className="bg-white hover:bg-[#F8FAFC]/60 transition-[background-color]"
                  >
                    <td className="py-3.5 px-4 sm:px-5 font-semibold text-[#0F172A] whitespace-nowrap">
                      {item.name}
                    </td>
                    <td className="py-3.5 px-4 sm:px-5 font-mono font-medium tabular-nums text-[#0F172A] whitespace-nowrap">
                      <span>{formatQuantity(item.totalStock)}</span>{' '}
                      <span className="font-sans text-xs font-normal text-[#64748B]">{item.unit}</span>
                    </td>
                    <td className="py-3.5 px-4 sm:px-5 whitespace-nowrap">
                      <StatusBadge variant={isActive ? 'success' : 'neutral'}>
                        {isActive ? 'Activo' : 'Discontinuado'}
                      </StatusBadge>
                    </td>
                    <td className="w-px py-3.5 px-4 sm:px-5 text-left whitespace-nowrap">
                      <div className="inline-flex items-center justify-start gap-1.5 whitespace-nowrap">
                        <SecondaryButton
                          type="button"
                          onClick={() => setBatchesModalIngredientId(item.id)}
                          aria-label={`Ver lotes de ${item.name}`}
                          className="px-2.5 py-1.5 text-xs whitespace-nowrap"
                        >
                          <ListBullets size={14} aria-hidden="true" />
                          <span>Lotes</span>
                        </SecondaryButton>

                        <SecondaryButton
                          type="button"
                          onClick={() => openStockForm(item)}
                          disabled={!isActive}
                          aria-label={`Gestionar stock de ${item.name}`}
                          className="px-2.5 py-1.5 text-xs whitespace-nowrap"
                        >
                          <StackPlus size={14} aria-hidden="true" />
                          <span>Stock</span>
                        </SecondaryButton>

                        <SecondaryButton
                          type="button"
                          onClick={() => openEditForm(item)}
                          aria-label={`Editar ${item.name}`}
                          className="px-2.5 py-1.5 text-xs whitespace-nowrap"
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
                            className="px-2.5 py-1.5 text-xs whitespace-nowrap"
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
                            className="px-2.5 py-1.5 text-xs whitespace-nowrap"
                          >
                            <ArrowCounterClockwise size={14} aria-hidden="true" />
                            <span>Reactivar</span>
                          </SecondaryButton>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </SurfaceCard>
      )}

      {batchesModalIngredient &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="inventory-batches-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 backdrop-blur-[1px] p-4"
          >
            <div
              data-testid={`ingredient-batches-${batchesModalIngredient.id}`}
              className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl shadow-xl"
            >
              <SurfaceCard className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 id="inventory-batches-modal-title" className="text-base font-bold text-[#0F172A]">
                      Lotes FIFO — {batchesModalIngredient.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#475569]">
                      Stock total:{' '}
                      <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                        {formatQuantity(batchesModalIngredient.totalStock)}
                      </span>{' '}
                      {batchesModalIngredient.unit}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBatchesModalIngredientId(null)}
                    aria-label="Cerrar lotes"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#475569] hover:bg-[#F1F5F9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 cursor-pointer"
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                </div>

                {batchesModalIngredient.batches.length === 0 ? (
                  <p className="py-4 text-sm text-[#64748B]">
                    Este ingrediente todavía no tiene lotes registrados.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#475569]">
                          <th scope="col" className="px-3.5 py-2.5 whitespace-nowrap">Fecha de ingreso</th>
                          <th scope="col" className="px-3.5 py-2.5 text-right whitespace-nowrap">Cantidad inicial</th>
                          <th scope="col" className="px-3.5 py-2.5 text-right whitespace-nowrap">Restante</th>
                          <th scope="col" className="px-3.5 py-2.5 text-right whitespace-nowrap">
                            Costo por {batchesModalIngredient.unit}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {batchesModalIngredient.batches.map((batch) => (
                          <tr key={batch.id} className="bg-white">
                            <td className="px-3.5 py-2.5 font-mono tabular-nums text-[#475569] whitespace-nowrap">
                              {formatBatchDate(batch.createdAt)}
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#0F172A] whitespace-nowrap">
                              {formatQuantity(batch.initialQuantity)} {batchesModalIngredient.unit}
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-[#0F172A] whitespace-nowrap">
                              {formatQuantity(batch.remainingQuantity)} {batchesModalIngredient.unit}
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#0F172A] whitespace-nowrap">
                              {formatCurrency(batch.unitCost)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </SurfaceCard>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
