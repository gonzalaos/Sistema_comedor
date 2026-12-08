import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  CaretDown,
  CookingPot,
  ImageSquare,
  ListChecks,
  PaperPlaneTilt,
  Plus,
  Trash,
  UploadSimple,
  WarningCircle,
} from '@phosphor-icons/react';
import { ApiError, resolveMediaUrl } from '../api/apiClient';
import { AlertBanner } from '../components/ui/AlertBanner';
import { FormInput } from '../components/ui/FormInput';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import {
  createKitchenDish,
  KitchenDishDetail,
  replaceKitchenDishIngredients,
  submitKitchenDishForReview,
  updateKitchenDish,
  uploadKitchenDishPhoto,
} from '../services/dishApi';
import { KitchenIngredient, listKitchenIngredients } from '../services/inventoryApi';

export type WizardStep = 1 | 2 | 3;

interface DishRecipeWizardProps {
  initialDish: KitchenDishDetail | null;
  onBack: () => void;
  onDishUpdated: (dish: KitchenDishDetail) => void;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function extractErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.message) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export const DishRecipeWizard: React.FC<DishRecipeWizardProps> = ({
  initialDish,
  onBack,
  onDishUpdated,
}) => {
  const [dish, setDish] = useState<KitchenDishDetail | null>(initialDish);
  const [step, setStep] = useState<WizardStep>(1);
  const [name, setName] = useState(initialDish?.name ?? '');
  const [description, setDescription] = useState(initialDish?.description ?? '');
  const [pendingPhotoFile, setPendingPhotoFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!pendingPhotoFile) {
      setLocalPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(pendingPhotoFile);
    setLocalPreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [pendingPhotoFile]);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; description?: string; photo?: string }>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!bannerSuccess) {
      return;
    }
    const timerId = window.setTimeout(() => {
      setBannerSuccess(null);
    }, 3500);
    return () => {
      window.clearTimeout(timerId);
    };
  }, [bannerSuccess]);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  interface DraftIngredientRow {
    ingredientId: string;
    ingredientName: string;
    unitLabel: string;
    quantity: string;
    outOfStock: boolean;
    discontinued: boolean;
  }

  const [recipeRows, setRecipeRows] = useState<DraftIngredientRow[]>(() =>
    (initialDish?.ingredients ?? []).map((item) => ({
      ingredientId: item.ingredientId,
      ingredientName: item.ingredientName,
      unitLabel: item.unitLabel,
      quantity: String(item.quantity),
      outOfStock: item.outOfStock,
      discontinued: item.ingredientStatus === 'DISCONTINUED',
    }))
  );
  const [selectedIngredientId, setSelectedIngredientId] = useState('');
  const [newQuantity, setNewQuantity] = useState('');
  const [ingredientFieldErrors, setIngredientFieldErrors] = useState<{
    ingredientId?: string;
    quantity?: string;
  }>({});
  const [ingredientError, setIngredientError] = useState<string | null>(null);
  const [isSavingIngredients, setIsSavingIngredients] = useState(false);
  const [submitFieldErrors, setSubmitFieldErrors] = useState<Record<string, string>>({});
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  useEffect(() => {
    if (step !== 3) {
      setSubmitFieldErrors({});
    }
  }, [step]);

  const handleSubmitForReview = async () => {
    if (!dish) {
      return;
    }
    setBannerError(null);
    setBannerSuccess(null);
    setSubmitFieldErrors({});
    setIsSubmittingReview(true);
    try {
      const submitted = await submitKitchenDishForReview(dish.id);
      setDish(submitted);
      onDishUpdated(submitted);
      setBannerSuccess('Ficha enviada a revisión del administrador.');
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setSubmitFieldErrors(err.fieldErrors);
      } else {
        setBannerError(
          extractErrorMessage(err, 'Completa los requisitos pendientes antes de enviar el plato a revisión.')
        );
      }
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const { data: rawActiveIngredients } = useQuery<KitchenIngredient[]>({
    queryKey: ['kitchen', 'ingredients'],
    queryFn: () => listKitchenIngredients(),
    staleTime: 0,
    enabled: step === 2,
  });

  const activeIngredients = Array.isArray(rawActiveIngredients) ? rawActiveIngredients : [];
  const availableOptions = useMemo(() => {
    const usedIds = new Set(recipeRows.map((row) => row.ingredientId));
    return activeIngredients.filter((item) => !usedIds.has(item.id));
  }, [activeIngredients, recipeRows]);

  const selectedIngredient = useMemo(
    () => activeIngredients.find((item) => item.id === selectedIngredientId) ?? null,
    [activeIngredients, selectedIngredientId]
  );

  const parsePositiveQuantity = (raw: string): number | null => {
    const normalized = raw.trim().replace(',', '.');
    if (!/^\d+(\.\d{1,3})?$/.test(normalized)) {
      return null;
    }
    const parsed = Number(normalized);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return null;
    }
    return parsed;
  };

  const handleAddIngredient = () => {
    setIngredientError(null);
    setBannerError(null);
    setBannerSuccess(null);

    const errors: { ingredientId?: string; quantity?: string } = {};
    if (!selectedIngredient) {
      errors.ingredientId = 'Seleccioná un ingrediente activo.';
    } else if (recipeRows.some((row) => row.ingredientId === selectedIngredient.id)) {
      errors.ingredientId = 'Ese ingrediente ya está en la receta.';
    }

    const parsed = parsePositiveQuantity(newQuantity);
    if (parsed === null) {
      errors.quantity = 'Debe ser mayor a cero (hasta 3 decimales).';
    }

    if (Object.keys(errors).length > 0 || !selectedIngredient || parsed === null) {
      setIngredientFieldErrors(errors);
      return;
    }

    setIngredientFieldErrors({});
    setRecipeRows((prev) => [
      ...prev,
      {
        ingredientId: selectedIngredient.id,
        ingredientName: selectedIngredient.name,
        unitLabel: selectedIngredient.unit,
        quantity: String(parsed),
        outOfStock: selectedIngredient.totalStock <= 0,
        discontinued: false,
      },
    ]);
    setSelectedIngredientId('');
    setNewQuantity('');
  };

  const handleRowQuantityChange = (ingredientId: string, value: string) => {
    setRecipeRows((prev) =>
      prev.map((row) => (row.ingredientId === ingredientId ? { ...row, quantity: value } : row))
    );
    if (ingredientError) {
      setIngredientError(null);
    }
    if (bannerError) {
      setBannerError(null);
    }
  };

  const handleRemoveRow = (ingredientId: string) => {
    setRecipeRows((prev) => prev.filter((row) => row.ingredientId !== ingredientId));
  };

  const isStep1Unchanged =
    dish !== null &&
    name.trim() === dish.name &&
    description.trim() === dish.description &&
    !pendingPhotoFile;

  const isStep2Unchanged = useMemo(() => {
    const savedIngredients = dish?.ingredients ?? [];
    if (recipeRows.length !== savedIngredients.length) {
      return false;
    }
    return recipeRows.every((row, index) => {
      const saved = savedIngredients[index];
      if (!saved || row.ingredientId !== saved.ingredientId) {
        return false;
      }
      const parsed = parsePositiveQuantity(row.quantity);
      return parsed !== null && parsed === saved.quantity;
    });
  }, [dish?.ingredients, recipeRows]);

  const saveStep2 = async (advanceToStep3: boolean) => {
    if (!dish) {
      return;
    }
    setIngredientError(null);
    setBannerError(null);
    setBannerSuccess(null);

    if (isStep2Unchanged) {
      if (advanceToStep3) {
        setStep(3);
      }
      return;
    }

    const payloadItems: { ingredientId: string; quantity: number }[] = [];
    for (const row of recipeRows) {
      if (row.discontinued) {
        setIngredientError(
          `Quitá el ingrediente discontinuado "${row.ingredientName}" antes de guardar la receta.`
        );
        return;
      }
      const parsed = parsePositiveQuantity(row.quantity);
      if (parsed === null) {
        setIngredientError(
          `La cantidad de "${row.ingredientName}" debe ser mayor a cero y tener hasta 3 decimales.`
        );
        return;
      }
      payloadItems.push({ ingredientId: row.ingredientId, quantity: parsed });
    }

    setIsSavingIngredients(true);
    try {
      const updated = await replaceKitchenDishIngredients(dish.id, { ingredients: payloadItems });
      setDish(updated);
      setRecipeRows(
        updated.ingredients.map((item) => ({
          ingredientId: item.ingredientId,
          ingredientName: item.ingredientName,
          unitLabel: item.unitLabel,
          quantity: String(item.quantity),
          outOfStock: item.outOfStock,
          discontinued: item.ingredientStatus === 'DISCONTINUED',
        }))
      );
      onDishUpdated(updated);
      setBannerSuccess('Ingredientes de la receta guardados correctamente.');
      if (advanceToStep3) {
        setStep(3);
      }
    } catch (err) {
      setBannerError(extractErrorMessage(err, 'No pudimos guardar los ingredientes de la receta.'));
    } finally {
      setIsSavingIngredients(false);
    }
  };

  const photoPreviewUrl = localPreviewUrl ?? resolveMediaUrl(dish?.photoUrl);

  const validateBaseFields = (): boolean => {
    const errors: { name?: string; description?: string } = {};
    if (!name.trim()) {
      errors.name = 'El nombre del plato es obligatorio.';
    } else if (name.trim().length > 120) {
      errors.name = 'El nombre del plato no puede superar los 120 caracteres.';
    }
    if (!description.trim()) {
      errors.description = 'La descripción del plato es obligatoria.';
    } else if (description.trim().length > 1000) {
      errors.description = 'La descripción del plato no puede superar los 1000 caracteres.';
    }
    setFieldErrors((prev) => ({ ...prev, name: errors.name, description: errors.description }));
    return Object.keys(errors).length === 0;
  };

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setBannerError(null);
    setBannerSuccess(null);

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        photo: 'La foto debe ser una imagen válida en formato JPG, PNG o WebP.',
      }));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        photo: 'La imagen supera el tamaño máximo permitido de 5 MB.',
      }));
      return;
    }

    setFieldErrors((prev) => ({ ...prev, photo: undefined }));

    if (!dish) {
      setPendingPhotoFile(file);
      return;
    }

    setIsUploadingPhoto(true);
    try {
      const updated = await uploadKitchenDishPhoto(dish.id, file);
      setDish(updated);
      onDishUpdated(updated);
      setBannerSuccess('Foto del plato actualizada correctamente.');
    } catch (err) {
      setBannerError(extractErrorMessage(err, 'No pudimos subir la foto del plato.'));
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const saveStep1 = async (advanceToStep2: boolean) => {
    setBannerError(null);
    setBannerSuccess(null);
    if (!validateBaseFields()) {
      return;
    }

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    if (isStep1Unchanged) {
      if (advanceToStep2) {
        setStep(2);
      }
      return;
    }

    setIsSaving(true);
    try {
      let saved = dish
        ? await updateKitchenDish(dish.id, { name: trimmedName, description: trimmedDescription })
        : await createKitchenDish({ name: trimmedName, description: trimmedDescription });

      if (pendingPhotoFile) {
        saved = await uploadKitchenDishPhoto(saved.id, pendingPhotoFile);
        setPendingPhotoFile(null);
      }

      setDish(saved);
      onDishUpdated(saved);
      setBannerSuccess(dish ? 'Cambios guardados en borrador.' : 'Ficha base creada en borrador.');
      if (advanceToStep2) {
        setStep(2);
      }
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setFieldErrors((prev) => ({
          ...prev,
          name: err.fieldErrors?.name ?? prev.name,
          description: err.fieldErrors?.description ?? prev.description,
        }));
      }
      setBannerError(extractErrorMessage(err, 'No pudimos guardar el borrador del plato.'));
    } finally {
      setIsSaving(false);
    }
  };

  const steps: { id: WizardStep; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
    { id: 1, label: '1. Ficha base', icon: CookingPot },
    { id: 2, label: '2. Ingredientes', icon: ListChecks },
    { id: 3, label: '3. Revisión y envío', icon: PaperPlaneTilt },
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 rounded-md py-1 transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} weight="bold" aria-hidden="true" />
          <span>Volver a recetas</span>
        </button>
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] truncate">
            {dish ? dish.name : 'Nueva receta en borrador'}
          </h2>
          <StatusBadge variant="warning">Borrador</StatusBadge>
        </div>
      </div>

      <ol aria-label="Pasos de creación de receta" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {steps.map((item) => {
          const Icon = item.icon;
          const isCurrent = step === item.id;
          return (
            <li
              key={item.id}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-semibold select-none ${
                isCurrent
                  ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]'
                  : 'border-[#E2E8F0] bg-white text-[#334155]'
              }`}
            >
              <Icon size={16} />
              <span>{item.label}</span>
            </li>
          );
        })}
      </ol>

      {step === 1 && (
        <SurfaceCard className="!rounded-lg p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 flex flex-col gap-4">
              <FormInput
                id="dish-name"
                label="Nombre del plato"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) {
                    setFieldErrors((prev) => ({ ...prev, name: undefined }));
                  }
                  if (bannerError) {
                    setBannerError(null);
                  }
                }}
                placeholder="Ej. Milanesa con puré"
                maxLength={120}
                error={fieldErrors.name}
                className="!rounded-md"
                required
              />

              <div className="flex-1 flex flex-col">
                <label
                  htmlFor="dish-description"
                  className="block text-xs font-semibold text-[#334155] mb-1.5"
                >
                  Descripción
                </label>
                <textarea
                  id="dish-description"
                  rows={5}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (fieldErrors.description) {
                      setFieldErrors((prev) => ({ ...prev, description: undefined }));
                    }
                    if (bannerError) {
                      setBannerError(null);
                    }
                  }}
                  maxLength={1000}
                  aria-invalid={Boolean(fieldErrors.description)}
                  placeholder="Describí la preparación, guarnición y presentación del plato."
                  className={`w-full flex-1 min-h-[168px] resize-none rounded-md border bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] focus:outline-none focus:bg-white transition duration-150 ${
                    fieldErrors.description
                      ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626]'
                      : 'border-[#CBD5E1] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]'
                  }`}
                />
                {fieldErrors.description && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626]">
                    {fieldErrors.description}
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col">
              <span className="block text-xs font-semibold text-[#334155] mb-1.5">
                Foto del plato
              </span>
              <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex items-center justify-center">
                {photoPreviewUrl ? (
                  <img
                    src={photoPreviewUrl}
                    alt={`Vista previa de ${dish?.name ?? 'plato'}`}
                    className="h-full w-full object-cover object-center"
                  />
                ) : (
                  <div className="text-center px-5 py-6 text-[#64748B]">
                    <ImageSquare size={34} className="mx-auto mb-2 text-[#94A3B8]" aria-hidden="true" />
                    <p className="text-xs font-medium text-[#475569]">
                      {pendingPhotoFile
                        ? `Archivo listo: ${pendingPhotoFile.name}`
                        : 'Opcional en borrador, obligatoria para enviar a revisión.'}
                    </p>
                    <p className="mt-1 text-[11px] text-[#64748B]">
                      Recomendado: 800×600 px (4:3)
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <input
                  id="dish-photo"
                  aria-label="Foto del plato"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  disabled={isUploadingPhoto || isSaving}
                  className="sr-only"
                />
                <label
                  htmlFor="dish-photo"
                  className={`inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] shadow-2xs transition-colors hover:bg-[#F8FAFC] ${
                    isUploadingPhoto || isSaving
                      ? 'opacity-50 pointer-events-none'
                      : 'cursor-pointer'
                  }`}
                >
                  <UploadSimple size={14} aria-hidden="true" />
                  <span>
                    {isUploadingPhoto
                      ? 'Subiendo...'
                      : photoPreviewUrl || pendingPhotoFile
                        ? 'Cambiar imagen'
                        : 'Seleccionar imagen'}
                  </span>
                </label>
                <span className="text-[11px] text-[#64748B]">
                  JPG, PNG o WebP · máx. 5 MB
                </span>
              </div>
              {fieldErrors.photo && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626]">
                  {fieldErrors.photo}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
            <PrimaryButton
              type="button"
              onClick={() => saveStep1(true)}
              disabled={isSaving || isUploadingPhoto}
              className="!w-auto !rounded-md px-5"
            >
              <span>
                {isSaving
                  ? 'Guardando...'
                  : isStep1Unchanged
                    ? 'Continuar a ingredientes'
                    : 'Guardar y continuar'}
              </span>
            </PrimaryButton>
          </div>
        </SurfaceCard>
      )}

      {step === 2 && (
        <SurfaceCard className="!rounded-lg p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
            <div className="md:col-span-6">
              <label
                htmlFor="recipe-ingredient-select"
                className="block text-xs font-semibold text-[#334155] mb-1.5"
              >
                Seleccionar ingrediente activo
              </label>
              <div className="relative">
                <select
                  id="recipe-ingredient-select"
                  value={selectedIngredientId}
                  aria-invalid={Boolean(ingredientFieldErrors.ingredientId)}
                  onChange={(e) => {
                    setSelectedIngredientId(e.target.value);
                    if (ingredientFieldErrors.ingredientId) {
                      setIngredientFieldErrors((prev) => ({ ...prev, ingredientId: undefined }));
                    }
                    if (ingredientError) {
                      setIngredientError(null);
                    }
                    if (bannerError) {
                      setBannerError(null);
                    }
                  }}
                  className={`min-h-[44px] w-full appearance-none pl-3.5 pr-10 py-2.5 rounded-md border bg-[#F8FAFC] text-sm text-[#0F172A] focus:bg-white focus:outline-none transition duration-150 cursor-pointer ${
                    ingredientFieldErrors.ingredientId
                      ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626]'
                      : 'border-[#CBD5E1] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]'
                  }`}
                >
                  <option value="">Elegí un ingrediente...</option>
                  {availableOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.unit}){item.totalStock <= 0 ? ' — Sin stock' : ''}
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
              {ingredientFieldErrors.ingredientId && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626]">
                  {ingredientFieldErrors.ingredientId}
                </p>
              )}
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="recipe-ingredient-qty"
                className="block text-xs font-semibold text-[#334155] mb-1.5"
              >
                Cantidad por porción{selectedIngredient ? ` (${selectedIngredient.unit})` : ''}
              </label>
              <input
                id="recipe-ingredient-qty"
                type="text"
                inputMode="decimal"
                value={newQuantity}
                aria-invalid={Boolean(ingredientFieldErrors.quantity)}
                onChange={(e) => {
                  setNewQuantity(e.target.value);
                  if (ingredientFieldErrors.quantity) {
                    setIngredientFieldErrors((prev) => ({ ...prev, quantity: undefined }));
                  }
                  if (ingredientError) {
                    setIngredientError(null);
                  }
                  if (bannerError) {
                    setBannerError(null);
                  }
                }}
                placeholder="Ej. 0.250"
                className={`min-h-[44px] w-full rounded-md border bg-[#F8FAFC] px-3 py-2.5 font-mono tabular-nums text-[13px] text-[#0F172A] placeholder-[#64748B] focus:bg-white focus:outline-none transition duration-150 ${
                  ingredientFieldErrors.quantity
                    ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626]'
                    : 'border-[#CBD5E1] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]'
                }`}
              />
              {ingredientFieldErrors.quantity && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626]">
                  {ingredientFieldErrors.quantity}
                </p>
              )}
            </div>

            <div className="md:col-span-3 md:pt-[22px]">
              <SecondaryButton
                type="button"
                onClick={handleAddIngredient}
                className="w-full min-h-[44px] !rounded-md py-2.5 text-sm"
              >
                <Plus size={16} aria-hidden="true" />
                <span>Agregar ingrediente</span>
              </SecondaryButton>
            </div>
          </div>

          {ingredientError && <AlertBanner variant="error" message={ingredientError} />}

          {recipeRows.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center">
              <p className="text-sm font-medium text-[#475569]">
                Todavía no asignaste ingredientes a esta receta.
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Agregá al menos un ingrediente activo con su cantidad exacta en la unidad base del inventario.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
              <table className="min-w-full divide-y divide-[#E2E8F0] text-sm">
                <thead className="bg-[#F8FAFC] text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  <tr>
                    <th className="px-4 py-2.5">Ingrediente</th>
                    <th className="px-4 py-2.5">Cantidad por porción</th>
                    <th className="px-4 py-2.5">Disponibilidad</th>
                    <th className="w-px px-4 py-2.5 text-center whitespace-nowrap">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] bg-white">
                  {recipeRows.map((row) => (
                    <tr key={row.ingredientId} className={row.discontinued ? 'bg-[#FEF2F2]/60' : ''}>
                      <td className="px-4 py-2.5 font-medium text-[#0F172A]">{row.ingredientName}</td>
                      <td className="px-4 py-2.5">
                        <div className="inline-flex items-center gap-2">
                          <input
                            type="text"
                            inputMode="decimal"
                            aria-label={`Cantidad de ${row.ingredientName}`}
                            value={row.quantity}
                            disabled={row.discontinued}
                            onChange={(e) => handleRowQuantityChange(row.ingredientId, e.target.value)}
                            className="w-28 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 font-mono tabular-nums text-[13px] text-[#0F172A] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] focus:outline-none transition duration-150 disabled:bg-[#F1F5F9]"
                          />
                          <span className="font-mono text-xs text-[#475569]">{row.unitLabel}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        {row.discontinued ? (
                          <StatusBadge
                            variant="warning"
                            className="!bg-[#FEF2F2] !text-[#991B1B] !border-[#FECACA]"
                          >
                            <WarningCircle size={13} aria-hidden="true" />
                            <span>Discontinuado</span>
                          </StatusBadge>
                        ) : row.outOfStock ? (
                          <StatusBadge variant="warning">Sin stock</StatusBadge>
                        ) : (
                          <StatusBadge variant="success">Disponible</StatusBadge>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <SecondaryButton
                          type="button"
                          onClick={() => handleRemoveRow(row.ingredientId)}
                          aria-label={`Quitar ${row.ingredientName}`}
                          className="px-2.5 py-1.5 !rounded-md text-xs whitespace-nowrap hover:!border-[#FECACA] hover:!bg-[#FEF2F2] hover:!text-[#DC2626]"
                        >
                          <Trash size={14} aria-hidden="true" />
                          <span>Quitar</span>
                        </SecondaryButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0]">
            <SecondaryButton type="button" onClick={() => setStep(1)} className="!w-auto !rounded-md px-4">
              <span>Volver a ficha base</span>
            </SecondaryButton>
            <PrimaryButton
              type="button"
              onClick={() => saveStep2(true)}
              disabled={isSavingIngredients}
              className="!w-auto !rounded-md px-5"
            >
              <span>
                {isSavingIngredients
                  ? 'Guardando...'
                  : isStep2Unchanged
                    ? 'Continuar a revisión'
                    : 'Guardar y continuar'}
              </span>
            </PrimaryButton>
          </div>
        </SurfaceCard>
      )}

      {step === 3 && dish && (
        <SurfaceCard className="!rounded-lg p-5 space-y-5">
          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#0F172A]">Revisión previa al envío</h3>
            <p className="text-sm text-[#475569]">
              Verificá que todos los requisitos estén completos. Una vez enviada, la ficha quedará en modo solo lectura mientras el administrador la revisa y costea.
            </p>
          </div>

          <ul className="space-y-2 text-sm">
            <li className="flex items-center justify-between gap-3 rounded-md border border-[#E2E8F0] px-3.5 py-2.5">
              <span className="font-medium text-[#0F172A]">
                Nombre y descripción: {dish.name}
              </span>
              <StatusBadge variant="success">Completo</StatusBadge>
            </li>
            <li className="flex items-center justify-between gap-3 rounded-md border border-[#E2E8F0] px-3.5 py-2.5">
              <span className="font-medium text-[#0F172A]">Foto del plato</span>
              {dish.photoUrl ? (
                <StatusBadge variant="success">Cargada</StatusBadge>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                >
                  Falta foto — Ir al Paso 1
                </button>
              )}
            </li>
            <li className="flex items-center justify-between gap-3 rounded-md border border-[#E2E8F0] px-3.5 py-2.5">
              <span className="font-medium text-[#0F172A]">
                Ingredientes asignados ({dish.ingredients.length})
              </span>
              {dish.ingredients.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                >
                  Sin ingredientes — Ir al Paso 2
                </button>
              ) : dish.ingredients.some((i) => i.ingredientStatus === 'DISCONTINUED') ? (
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
                >
                  Hay ingredientes discontinuados — Corregir en Paso 2
                </button>
              ) : (
                <StatusBadge variant="success">Listo</StatusBadge>
              )}
            </li>
          </ul>

          {Object.keys(submitFieldErrors).length > 0 && (
            <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3.5 space-y-1">
              {Object.entries(submitFieldErrors).map(([key, msg]) => (
                <p key={key} className="text-xs font-medium text-[#991B1B]">
                  {msg}
                </p>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0]">
            <SecondaryButton type="button" onClick={() => setStep(2)} className="!w-auto !rounded-md px-4">
              <span>Volver a ingredientes</span>
            </SecondaryButton>
            <PrimaryButton
              type="button"
              onClick={handleSubmitForReview}
              disabled={isSubmittingReview || dish.status !== 'DRAFT'}
              className="!w-auto !rounded-md px-5"
            >
              <PaperPlaneTilt size={16} aria-hidden="true" />
              <span>{isSubmittingReview ? 'Enviando...' : 'Enviar a revisión'}</span>
            </PrimaryButton>
          </div>
        </SurfaceCard>
      )}

      {(bannerError || bannerSuccess) && (
        <div className="fixed bottom-5 right-5 z-50 !m-0 w-[calc(100%-2.5rem)] max-w-sm space-y-2">
          {bannerError && (
            <div className="shadow-lg rounded-xl">
              <AlertBanner
                variant="error"
                message={bannerError}
                onDismiss={() => setBannerError(null)}
              />
            </div>
          )}
          {bannerSuccess && (
            <div className="shadow-lg rounded-xl">
              <AlertBanner
                variant="success"
                role="status"
                message={bannerSuccess}
                onDismiss={() => setBannerSuccess(null)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
