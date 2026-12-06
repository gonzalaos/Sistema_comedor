import { apiClient } from '../api/apiClient';
import { IngredientStatus, IngredientUnit } from './inventoryApi';

export type DishStatus = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'NEEDS_CORRECTION';

export interface KitchenDishSummary {
  id: string;
  name: string;
  description: string;
  status: DishStatus;
  photoUrl: string | null;
  ingredientCount: number;
  hasDiscontinuedIngredients: boolean;
  hasOutOfStockIngredients: boolean;
  updatedAt: string;
}

export interface KitchenDishIngredient {
  ingredientId: string;
  ingredientName: string;
  unit: IngredientUnit;
  unitLabel: string;
  quantity: number;
  ingredientStatus: IngredientStatus;
  totalStock: number;
  outOfStock: boolean;
}

export interface KitchenDishDetail {
  id: string;
  name: string;
  description: string;
  status: DishStatus;
  photoUrl: string | null;
  ingredients: KitchenDishIngredient[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateDishPayload {
  name: string;
  description: string;
}

export interface UpdateDishPayload {
  name: string;
  description: string;
}

export interface RecipeIngredientInput {
  ingredientId: string;
  quantity: number;
}

export interface ReplaceDishIngredientsPayload {
  ingredients: RecipeIngredientInput[];
}

export interface ListKitchenDishesParams {
  status?: 'DRAFT' | 'PENDING_REVIEW';
  search?: string;
}

export async function listKitchenDishes(
  params?: ListKitchenDishesParams
): Promise<KitchenDishSummary[]> {
  const query = new URLSearchParams();
  if (params?.status) {
    query.set('status', params.status);
  }
  if (params?.search && params.search.trim()) {
    query.set('search', params.search.trim());
  }
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return apiClient.get<KitchenDishSummary[]>(`/kitchen/dishes${suffix}`);
}

export async function getKitchenDish(dishId: string): Promise<KitchenDishDetail> {
  return apiClient.get<KitchenDishDetail>(`/kitchen/dishes/${dishId}`);
}

export async function createKitchenDish(
  payload: CreateDishPayload
): Promise<KitchenDishDetail> {
  return apiClient.post<KitchenDishDetail>('/kitchen/dishes', payload);
}

export async function updateKitchenDish(
  dishId: string,
  payload: UpdateDishPayload
): Promise<KitchenDishDetail> {
  return apiClient.put<KitchenDishDetail>(`/kitchen/dishes/${dishId}`, payload);
}

export async function uploadKitchenDishPhoto(
  dishId: string,
  file: File
): Promise<KitchenDishDetail> {
  const formData = new FormData();
  formData.append('file', file);
  return apiClient.put<KitchenDishDetail>(`/kitchen/dishes/${dishId}/photo`, formData);
}

export async function replaceKitchenDishIngredients(
  dishId: string,
  payload: ReplaceDishIngredientsPayload
): Promise<KitchenDishDetail> {
  return apiClient.put<KitchenDishDetail>(`/kitchen/dishes/${dishId}/ingredients`, payload);
}

export async function submitKitchenDishForReview(
  dishId: string
): Promise<KitchenDishDetail> {
  return apiClient.post<KitchenDishDetail>(`/kitchen/dishes/${dishId}/submit`);
}

export async function deleteKitchenDish(dishId: string): Promise<void> {
  await apiClient.delete<void>(`/kitchen/dishes/${dishId}`);
}
