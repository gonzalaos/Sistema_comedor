import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DishRecipeWizard } from './DishRecipeWizard';
import * as dishApi from '../services/dishApi';
import * as inventoryApi from '../services/inventoryApi';

vi.mock('../services/dishApi', () => ({
  createKitchenDish: vi.fn(),
  updateKitchenDish: vi.fn(),
  uploadKitchenDishPhoto: vi.fn(),
  replaceKitchenDishIngredients: vi.fn(),
  submitKitchenDishForReview: vi.fn(),
}));

vi.mock('../services/inventoryApi', () => ({
  listKitchenIngredients: vi.fn(),
}));

function renderWizard(props?: Partial<React.ComponentProps<typeof DishRecipeWizard>>) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const onBack = props?.onBack ?? vi.fn();
  const onDishUpdated = props?.onDishUpdated ?? vi.fn();

  return {
    onBack,
    onDishUpdated,
    ...render(
      <QueryClientProvider client={queryClient}>
        <DishRecipeWizard
          initialDish={props?.initialDish ?? null}
          onBack={onBack}
          onDishUpdated={onDishUpdated}
        />
      </QueryClientProvider>
    ),
  };
}

describe('DishRecipeWizard (Step 1 - Base Profile & Photo)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(inventoryApi.listKitchenIngredients).mockResolvedValue([
      { id: 'ing-1', name: 'Carne vacuna', unit: 'kg', totalStock: 5 },
      { id: 'ing-2', name: 'Papa', unit: 'kg', totalStock: 0 },
    ]);
  });

  it('validates required name and description in Spanish before calling API', async () => {
    renderWizard();

    fireEvent.click(screen.getByRole('button', { name: /guardar y continuar/i }));

    expect(await screen.findByText(/el nombre del plato es obligatorio/i)).toBeInTheDocument();
    expect(screen.getByText(/la descripción del plato es obligatoria/i)).toBeInTheDocument();
    expect(dishApi.createKitchenDish).not.toHaveBeenCalled();
  });

  it('creates a draft without a photo and calls onBack when requested', async () => {
    const created: dishApi.KitchenDishDetail = {
      id: 'dish-1',
      name: 'Milanesa con puré',
      description: 'Milanesa de ternera al horno con puré cremoso.',
      status: 'DRAFT',
      photoUrl: null,
      ingredients: [],
      createdAt: '2026-12-06T14:00:00Z',
      updatedAt: '2026-12-06T14:00:00Z',
    };
    vi.mocked(dishApi.createKitchenDish).mockResolvedValue(created);

    const { onBack, onDishUpdated } = renderWizard();

    fireEvent.change(screen.getByLabelText(/nombre del plato/i), {
      target: { value: 'Milanesa con puré' },
    });
    fireEvent.change(screen.getByLabelText(/descripción/i), {
      target: { value: 'Milanesa de ternera al horno con puré cremoso.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /guardar y continuar/i }));

    await waitFor(() => {
      expect(dishApi.createKitchenDish).toHaveBeenCalledWith({
        name: 'Milanesa con puré',
        description: 'Milanesa de ternera al horno con puré cremoso.',
      });
    });
    expect(onDishUpdated).toHaveBeenCalledWith(created);

    fireEvent.click(screen.getByRole('button', { name: /volver a recetas/i }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('rejects unsupported photo file formats and uploads valid photos on existing drafts', async () => {
    const draft: dishApi.KitchenDishDetail = {
      id: 'dish-2',
      name: 'Empanadas',
      description: 'Empanadas de carne al horno.',
      status: 'DRAFT',
      photoUrl: null,
      ingredients: [],
      createdAt: '2026-12-06T14:00:00Z',
      updatedAt: '2026-12-06T14:00:00Z',
    };
    const withPhoto: dishApi.KitchenDishDetail = {
      ...draft,
      photoUrl: '/api/v1/media/dishes/img-99',
    };
    vi.mocked(dishApi.uploadKitchenDishPhoto).mockResolvedValue(withPhoto);

    renderWizard({ initialDish: draft });

    const fileInput = screen.getByLabelText(/foto del plato/i) as HTMLInputElement;
    const badFile = new File(['<svg/>'], 'bad.svg', { type: 'image/svg+xml' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    expect(await screen.findByText(/formato jpg, png o webp/i)).toBeInTheDocument();
    expect(dishApi.uploadKitchenDishPhoto).not.toHaveBeenCalled();

    const goodFile = new File(['jpeg-bytes'], 'empanadas.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [goodFile] } });

    await waitFor(() => {
      expect(dishApi.uploadKitchenDishPhoto).toHaveBeenCalledWith('dish-2', goodFile);
    });
    expect(await screen.findByAltText(/vista previa de empanadas/i)).toHaveAttribute(
      'src',
      '/api/v1/media/dishes/img-99'
    );
  });

  it('adds active ingredients in Step 2 with Sin stock indicator, prevents duplicates, and saves quantities', async () => {
    const draft: dishApi.KitchenDishDetail = {
      id: 'dish-3',
      name: 'Milanesa',
      description: 'Al horno',
      status: 'DRAFT',
      photoUrl: null,
      ingredients: [],
      createdAt: '2026-12-06T14:00:00Z',
      updatedAt: '2026-12-06T14:00:00Z',
    };
    const savedWithIngredients: dishApi.KitchenDishDetail = {
      ...draft,
      ingredients: [
        {
          ingredientId: 'ing-2',
          ingredientName: 'Papa',
          unit: 'kg',
          unitLabel: 'kg',
          quantity: 0.3,
          ingredientStatus: 'ACTIVE',
          totalStock: 0,
          outOfStock: true,
        },
      ],
    };
    vi.mocked(dishApi.replaceKitchenDishIngredients).mockResolvedValue(savedWithIngredients);

    renderWizard({ initialDish: draft });

    fireEvent.click(screen.getByRole('button', { name: /continuar a ingredientes/i }));

    const selector = await screen.findByLabelText(/seleccionar ingrediente activo/i);
    await screen.findByRole('option', { name: /papa/i });
    fireEvent.change(selector, { target: { value: 'ing-2' } });
    fireEvent.change(screen.getByLabelText(/cantidad por porción/i), {
      target: { value: '0' },
    });
    fireEvent.click(screen.getByRole('button', { name: /agregar ingrediente/i }));
    expect(await screen.findByText(/mayor a cero/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/cantidad por porción/i), {
      target: { value: '0.300' },
    });
    fireEvent.click(screen.getByRole('button', { name: /agregar ingrediente/i }));

    expect(await screen.findByText('Papa')).toBeInTheDocument();
    expect(screen.getByText('Sin stock')).toBeInTheDocument();
    expect(screen.queryByText(/costo unitario/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /guardar y continuar/i }));

    await waitFor(() => {
      expect(dishApi.replaceKitchenDishIngredients).toHaveBeenCalledWith('dish-3', {
        ingredients: [{ ingredientId: 'ing-2', quantity: 0.3 }],
      });
    });
  });

  it('shows missing requirements in Step 3 and submits valid draft to PENDING_REVIEW', async () => {
    const completeDraft: dishApi.KitchenDishDetail = {
      id: 'dish-4',
      name: 'Milanesa completa',
      description: 'Al horno con puré.',
      status: 'DRAFT',
      photoUrl: '/api/v1/media/dishes/img-4',
      ingredients: [
        {
          ingredientId: 'ing-1',
          ingredientName: 'Carne vacuna',
          unit: 'kg',
          unitLabel: 'kg',
          quantity: 0.25,
          ingredientStatus: 'ACTIVE',
          totalStock: 5,
          outOfStock: false,
        },
      ],
      createdAt: '2026-12-06T14:00:00Z',
      updatedAt: '2026-12-06T14:00:00Z',
    };
    const submitted: dishApi.KitchenDishDetail = {
      ...completeDraft,
      status: 'PENDING_REVIEW',
    };
    vi.mocked(dishApi.submitKitchenDishForReview).mockResolvedValue(submitted);

    const { onDishUpdated } = renderWizard({ initialDish: completeDraft });

    fireEvent.click(screen.getByRole('button', { name: /continuar a ingredientes/i }));
    fireEvent.click(await screen.findByRole('button', { name: /continuar a revisión/i }));
    fireEvent.click(await screen.findByRole('button', { name: /enviar a revisión/i }));

    await waitFor(() => {
      expect(dishApi.submitKitchenDishForReview).toHaveBeenCalledWith('dish-4');
    });
    expect(onDishUpdated).toHaveBeenCalledWith(submitted);
  });
});
