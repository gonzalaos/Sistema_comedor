import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle,
  CookingPot,
  ImageSquare,
  ListChecks,
  PaperPlaneTilt,
  UploadSimple,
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
  updateKitchenDish,
  uploadKitchenDishPhoto,
} from '../services/dishApi';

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
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; description?: string; photo?: string }>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const photoPreviewUrl = resolveMediaUrl(dish?.photoUrl);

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

    setIsSaving(true);
    try {
      let saved = dish
        ? await updateKitchenDish(dish.id, { name: name.trim(), description: description.trim() })
        : await createKitchenDish({ name: name.trim(), description: description.trim() });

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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <SecondaryButton type="button" onClick={onBack} className="!w-auto px-3 py-2 text-xs">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Volver a recetas</span>
          </SecondaryButton>
          <h2 className="text-lg font-bold tracking-tight text-[#0F172A] truncate">
            {dish ? dish.name : 'Nueva receta en borrador'}
          </h2>
          <StatusBadge variant="warning">Borrador</StatusBadge>
        </div>
      </div>

      <nav aria-label="Pasos de creación de receta" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {steps.map((item) => {
          const Icon = item.icon;
          const isCurrent = step === item.id;
          const isDisabled = item.id > 1 && !dish;
          return (
            <button
              key={item.id}
              type="button"
              disabled={isDisabled}
              onClick={() => !isDisabled && setStep(item.id)}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                isCurrent
                  ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]'
                  : isDisabled
                    ? 'border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] cursor-not-allowed'
                    : 'border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC] cursor-pointer'
              }`}
            >
              <Icon size={16} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {bannerError && (
        <AlertBanner variant="error" title="Revisá la información">
          {bannerError}
        </AlertBanner>
      )}
      {bannerSuccess && (
        <AlertBanner variant="success" title="Guardado">
          {bannerSuccess}
        </AlertBanner>
      )}

      {step === 1 && (
        <SurfaceCard className="!rounded-lg p-5 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <FormInput
                id="dish-name"
                label="Nombre del plato"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Milanesa con puré"
                maxLength={120}
                error={fieldErrors.name}
                required
              />

              <div>
                <label
                  htmlFor="dish-description"
                  className="block text-sm font-medium text-[#0F172A] mb-1.5"
                >
                  Descripción
                </label>
                <textarea
                  id="dish-description"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={1000}
                  placeholder="Describí la preparación, guarnición y presentación del plato."
                  className={`w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 ${
                    fieldErrors.description
                      ? 'border-[#DC2626] focus:ring-[#DC2626]/20'
                      : 'border-[#CBD5E1] focus:border-[#2563EB] focus:ring-[#2563EB]/20'
                  }`}
                />
                {fieldErrors.description && (
                  <p role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                    {fieldErrors.description}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <label
                htmlFor="dish-photo"
                className="block text-sm font-medium text-[#0F172A]"
              >
                Foto del plato
              </label>
              <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex items-center justify-center">
                {photoPreviewUrl ? (
                  <img
                    src={photoPreviewUrl}
                    alt={`Vista previa de ${dish?.name ?? 'plato'}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="text-center px-4 py-6 text-[#64748B]">
                    <ImageSquare size={32} className="mx-auto mb-2 text-[#94A3B8]" aria-hidden="true" />
                    <p className="text-xs font-medium">
                      {pendingPhotoFile
                        ? `Archivo listo: ${pendingPhotoFile.name}`
                        : 'Opcional en borrador, obligatoria para enviar a revisión.'}
                    </p>
                  </div>
                )}
              </div>

              <input
                id="dish-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
                disabled={isUploadingPhoto || isSaving}
                className="block w-full text-xs text-[#475569] file:mr-3 file:rounded-md file:border file:border-[#CBD5E1] file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#0F172A] hover:file:bg-[#F8FAFC] cursor-pointer"
              />
              <p className="text-xs text-[#64748B] flex items-center gap-1.5">
                <UploadSimple size={14} aria-hidden="true" />
                <span>JPG, PNG o WebP hasta 5 MB.</span>
              </p>
              {fieldErrors.photo && (
                <p role="alert" className="text-xs font-medium text-[#DC2626]">
                  {fieldErrors.photo}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
            <SecondaryButton
              type="button"
              onClick={() => saveStep1(false)}
              disabled={isSaving || isUploadingPhoto}
              className="!w-auto px-4"
            >
              <CheckCircle size={16} aria-hidden="true" />
              <span>{isSaving ? 'Guardando...' : 'Guardar borrador'}</span>
            </SecondaryButton>
            <PrimaryButton
              type="button"
              onClick={() => saveStep1(true)}
              disabled={isSaving || isUploadingPhoto}
              className="!w-auto px-5"
            >
              <span>Continuar a ingredientes</span>
            </PrimaryButton>
          </div>
        </SurfaceCard>
      )}

      {step === 2 && (
        <SurfaceCard className="!rounded-lg p-5">
          <p className="text-sm text-[#475569]">
            Paso 2 (Ingredientes) se completará en la siguiente fase.
          </p>
        </SurfaceCard>
      )}

      {step === 3 && (
        <SurfaceCard className="!rounded-lg p-5">
          <p className="text-sm text-[#475569]">
            Paso 3 (Revisión y envío) se completará en la fase de envío.
          </p>
        </SurfaceCard>
      )}
    </div>
  );
};
