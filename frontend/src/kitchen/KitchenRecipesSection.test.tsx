import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KitchenRecipesSection } from './KitchenRecipesSection';
import * as dishApi from '../services/dishApi';

vi.mock('../services/dishApi', () => ({
  listKitchenDishes: vi.fn(),
  getKitchenDish: vi.fn(),
  createKitchenDish: vi.fn(),
  updateKitchenDish: vi.fn(),
  uploadKitchenDishPhoto: vi.fn(),
  deleteKitchenDish: vi.fn(),
}));

function renderRecipesSection() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <KitchenRecipesSection />
    </QueryClientProvider>
  );
}

describe('KitchenRecipesSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists dishes, filters by status pills and search, and hides delete on PENDING_REVIEW', async () => {
    vi.mocked(dishApi.listKitchenDishes).mockResolvedValue([
      {
        id: 'dish-1',
        name: 'Milanesa con puré',
        description: 'Al horno',
        status: 'DRAFT',
        photoUrl: null,
        ingredientCount: 2,
        hasDiscontinuedIngredients: false,
        hasOutOfStockIngredients: true,
        updatedAt: '2026-12-06T14:00:00Z',
      },
      {
        id: 'dish-2',
        name: 'Ensalada César',
        description: 'Con pollo',
        status: 'PENDING_REVIEW',
        photoUrl: '/api/v1/media/dishes/img-2',
        ingredientCount: 4,
        hasDiscontinuedIngredients: false,
        hasOutOfStockIngredients: false,
        updatedAt: '2026-12-06T14:10:00Z',
      },
    ]);

    renderRecipesSection();

    expect(await screen.findByText('Milanesa con puré')).toBeInTheDocument();
    expect(screen.getByText('Ensalada César')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /eliminar borrador/i })).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: /pendiente de revisión/i }));
    expect(screen.queryByText('Milanesa con puré')).not.toBeInTheDocument();
    expect(screen.getByText('Ensalada César')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /todos/i }));
    fireEvent.change(screen.getByPlaceholderText(/buscar receta por nombre/i), {
      target: { value: 'mila' },
    });
    expect(screen.getByText('Milanesa con puré')).toBeInTheDocument();
    expect(screen.queryByText('Ensalada César')).not.toBeInTheDocument();
  });

  it('opens DishRecipeWizard for new recipe and deletes a draft after confirmation', async () => {
    vi.mocked(dishApi.listKitchenDishes).mockResolvedValue([
      {
        id: 'dish-1',
        name: 'Sopa crema',
        description: 'De zapallo',
        status: 'DRAFT',
        photoUrl: null,
        ingredientCount: 0,
        hasDiscontinuedIngredients: false,
        hasOutOfStockIngredients: false,
        updatedAt: '2026-12-06T14:00:00Z',
      },
    ]);
    vi.mocked(dishApi.deleteKitchenDish).mockResolvedValue();

    renderRecipesSection();

    expect(await screen.findByText('Sopa crema')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /eliminar borrador/i }));
    fireEvent.click(screen.getByRole('button', { name: /confirmar eliminación/i }));

    await waitFor(() => {
      expect(dishApi.deleteKitchenDish).toHaveBeenCalledWith('dish-1');
    });

    fireEvent.click(screen.getByRole('button', { name: /nueva receta/i }));
    expect(await screen.findByText(/nueva receta en borrador/i)).toBeInTheDocument();
  });

  it('opens DishReadOnlyDetail when clicking a PENDING_REVIEW dish', async () => {
    vi.mocked(dishApi.listKitchenDishes).mockResolvedValue([
      {
        id: 'dish-2',
        name: 'Ensalada César',
        description: 'Con pollo',
        status: 'PENDING_REVIEW',
        photoUrl: '/api/v1/media/dishes/img-2',
        ingredientCount: 1,
        hasDiscontinuedIngredients: false,
        hasOutOfStockIngredients: false,
        updatedAt: '2026-12-06T14:10:00Z',
      },
    ]);
    vi.mocked(dishApi.getKitchenDish).mockResolvedValue({
      id: 'dish-2',
      name: 'Ensalada César',
      description: 'Con pollo',
      status: 'PENDING_REVIEW',
      photoUrl: '/api/v1/media/dishes/img-2',
      ingredients: [
        {
          ingredientId: 'ing-1',
          ingredientName: 'Lechuga',
          unit: 'kg',
          unitLabel: 'kg',
          quantity: 0.2,
          ingredientStatus: 'ACTIVE',
          totalStock: 3,
          outOfStock: false,
        },
      ],
      createdAt: '2026-12-06T14:00:00Z',
      updatedAt: '2026-12-06T14:10:00Z',
    });

    renderRecipesSection();

    expect(await screen.findByText('Ensalada César')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /ver ficha/i }));

    expect(await screen.findByText(/solo lectura mientras el administrador revisa la ficha/i)).toBeInTheDocument();
    expect(screen.getByText('Lechuga')).toBeInTheDocument();
  });
});
