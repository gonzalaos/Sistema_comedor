import { apiClient } from '../api/apiClient';

export type IngredientUnit = 'g' | 'kg' | 'ml' | 'l' | 'unidad';

export type IngredientStatus = 'ACTIVE' | 'DISCONTINUED';

export type AdminIngredientFilterStatus = IngredientStatus | 'ALL';

export interface IngredientBatch {
  id: string;
  initialQuantity: number;
  remainingQuantity: number;
  unitCost: number;
  createdAt: string;
}

export interface AdminIngredient {
  id: string;
  name: string;
  unit: IngredientUnit;
  status: IngredientStatus;
  totalStock: number;
  hasBatches: boolean;
  batches: IngredientBatch[];
}

export interface KitchenIngredient {
  id: string;
  name: string;
  unit: IngredientUnit;
  totalStock: number;
}

export interface CreateIngredientPayload {
  name: string;
  unit: IngredientUnit;
  initialStock: number;
  unitCost?: number | null;
}

export interface UpdateIngredientPayload {
  name: string;
  unit: IngredientUnit;
}

export interface AddIngredientBatchPayload {
  quantity: number;
  unitCost: number;
}

export interface AdjustIngredientStockPayload {
  targetStock: number;
  unitCost?: number | null;
}

export const INGREDIENT_UNITS: ReadonlyArray<{ value: IngredientUnit; label: string }> = [
  { value: 'g', label: 'g (Gramos)' },
  { value: 'kg', label: 'kg (Kilogramos)' },
  { value: 'ml', label: 'ml (Mililitros)' },
  { value: 'l', label: 'l (Litros)' },
  { value: 'unidad', label: 'unidad (Unidades)' },
];

export async function listAdminIngredients(
  status: AdminIngredientFilterStatus = 'ACTIVE',
  query?: string
): Promise<AdminIngredient[]> {
  const params = new URLSearchParams();
  params.set('status', status);
  if (query && query.trim()) {
    params.set('q', query.trim());
  }
  return apiClient.get<AdminIngredient[]>(`/admin/ingredients?${params.toString()}`);
}

export async function createAdminIngredient(
  payload: CreateIngredientPayload
): Promise<AdminIngredient> {
  return apiClient.post<AdminIngredient>('/admin/ingredients', payload);
}

export async function updateAdminIngredient(
  ingredientId: string,
  payload: UpdateIngredientPayload
): Promise<AdminIngredient> {
  return apiClient.put<AdminIngredient>(`/admin/ingredients/${ingredientId}`, payload);
}

export async function discontinueAdminIngredient(
  ingredientId: string
): Promise<AdminIngredient> {
  return apiClient.patch<AdminIngredient>(`/admin/ingredients/${ingredientId}/discontinue`);
}

export async function reactivateAdminIngredient(
  ingredientId: string
): Promise<AdminIngredient> {
  return apiClient.patch<AdminIngredient>(`/admin/ingredients/${ingredientId}/reactivate`);
}

export async function addIngredientBatch(
  ingredientId: string,
  payload: AddIngredientBatchPayload
): Promise<AdminIngredient> {
  return apiClient.post<AdminIngredient>(`/admin/ingredients/${ingredientId}/batches`, payload);
}

export async function adjustIngredientStock(
  ingredientId: string,
  payload: AdjustIngredientStockPayload
): Promise<AdminIngredient> {
  return apiClient.patch<AdminIngredient>(`/admin/ingredients/${ingredientId}/stock`, payload);
}

export async function listKitchenIngredients(query?: string): Promise<KitchenIngredient[]> {
  const params = new URLSearchParams();
  if (query && query.trim()) {
    params.set('q', query.trim());
  }
  const suffix = params.toString() ? `?${params.toString()}` : '';
  return apiClient.get<KitchenIngredient[]>(`/kitchen/ingredients${suffix}`);
}
