import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { InventoryManagementSection } from './InventoryManagementSection';
import * as inventoryApi from '../services/inventoryApi';
import { ApiError } from '../api/apiClient';

const ACTIVE_TOMATO: inventoryApi.AdminIngredient = {
  id: 'ing-1',
  name: 'Tomate',
  unit: 'kg',
  status: 'ACTIVE',
  totalStock: 5,
  hasBatches: true,
  batches: [
    {
      id: 'batch-1',
      initialQuantity: 5,
      remainingQuantity: 5,
      unitCost: 1000,
      createdAt: '2026-12-04T19:00:00Z',
    },
  ],
};

const ACTIVE_SALT: inventoryApi.AdminIngredient = {
  id: 'ing-2',
  name: 'Sal fina',
  unit: 'kg',
  status: 'ACTIVE',
  totalStock: 0,
  hasBatches: false,
  batches: [],
};

const DISCONTINUED_PEPPER: inventoryApi.AdminIngredient = {
  id: 'ing-3',
  name: 'Pimienta negra',
  unit: 'g',
  status: 'DISCONTINUED',
  totalStock: 200,
  hasBatches: true,
  batches: [
    {
      id: 'batch-2',
      initialQuantity: 200,
      remainingQuantity: 200,
      unitCost: 25,
      createdAt: '2026-12-04T18:00:00Z',
    },
  ],
};

describe('InventoryManagementSection', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const renderSection = () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    return render(
      <QueryClientProvider client={queryClient}>
        <InventoryManagementSection />
      </QueryClientProvider>
    );
  };

  it('renders loading skeleton, active rows without unit cost on summary row, and expandable batch details', async () => {
    vi.spyOn(inventoryApi, 'listAdminIngredients').mockResolvedValue([ACTIVE_TOMATO, ACTIVE_SALT]);
    const user = userEvent.setup();

    renderSection();

    expect(screen.getByTestId('inventory-loading-skeleton')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Tomate')).toBeInTheDocument();
    });

    const tomatoRow = screen.getByTestId('ingredient-row-ing-1');
    expect(within(tomatoRow).getByText('5')).toBeInTheDocument();
    expect(within(tomatoRow).getByText('kg')).toBeInTheDocument();
    expect(within(tomatoRow).getByText('Activo')).toBeInTheDocument();
    expect(within(tomatoRow).queryByText(/1\.000/)).not.toBeInTheDocument();

    await user.click(within(tomatoRow).getByRole('button', { name: /Ver lotes/i }));

    await waitFor(() => {
      expect(screen.getByTestId('ingredient-batches-ing-1')).toBeInTheDocument();
    });
    expect(within(screen.getByTestId('ingredient-batches-ing-1')).getByText(/1\.000/)).toBeInTheDocument();
  });

  it('filters by status (ACTIVE default, DISCONTINUED, ALL) and searches by name', async () => {
    const listSpy = vi
      .spyOn(inventoryApi, 'listAdminIngredients')
      .mockImplementation(async (status) => {
        if (status === 'DISCONTINUED') return [DISCONTINUED_PEPPER];
        if (status === 'ALL') return [ACTIVE_TOMATO, DISCONTINUED_PEPPER];
        return [ACTIVE_TOMATO, ACTIVE_SALT];
      });
    const user = userEvent.setup();

    renderSection();

    await waitFor(() => {
      expect(screen.getByText('Tomate')).toBeInTheDocument();
    });
    expect(listSpy).toHaveBeenCalledWith('ACTIVE');

    await user.type(screen.getByPlaceholderText(/Buscar ingrediente/i), 'sal');
    expect(screen.queryByText('Tomate')).not.toBeInTheDocument();
    expect(screen.getByText('Sal fina')).toBeInTheDocument();

    await user.clear(screen.getByPlaceholderText(/Buscar ingrediente/i));
    await user.click(screen.getByRole('button', { name: 'Discontinuados' }));

    await waitFor(() => {
      expect(screen.getByText('Pimienta negra')).toBeInTheDocument();
    });
    expect(listSpy).toHaveBeenCalledWith('DISCONTINUED');
  });

  it('renders error banner with retry and empty state when no ingredients exist', async () => {
    vi.spyOn(inventoryApi, 'listAdminIngredients')
      .mockRejectedValueOnce(
        new ApiError(500, {
          code: 'SERVER_ERROR',
          message: 'Error al cargar inventario',
          timestamp: '',
        })
      )
      .mockResolvedValueOnce([]);
    const user = userEvent.setup();

    renderSection();

    await waitFor(() => {
      expect(screen.getByText('Error al cargar inventario')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Reintentar/i }));

    await waitFor(() => {
      expect(screen.getByText(/No hay ingredientes/i)).toBeInTheDocument();
    });
  });

  it('creates an ingredient with 0 initial stock without cost, and validates cost when stock > 0', async () => {
    vi.spyOn(inventoryApi, 'listAdminIngredients').mockResolvedValue([]);
    const createSpy = vi
      .spyOn(inventoryApi, 'createAdminIngredient')
      .mockResolvedValue(ACTIVE_SALT);
    const user = userEvent.setup();

    renderSection();

    await waitFor(() => {
      expect(screen.getByText(/No hay ingredientes/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Nuevo ingrediente/i }));

    await user.type(screen.getByLabelText(/Nombre del ingrediente/i), 'Sal fina');
    await user.selectOptions(screen.getByLabelText(/Unidad de medida/i), 'kg');
    await user.clear(screen.getByLabelText(/Stock inicial/i));
    await user.type(screen.getByLabelText(/Stock inicial/i), '0');

    expect(screen.queryByLabelText(/Costo unitario/i)).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText(/Stock inicial/i));
    await user.type(screen.getByLabelText(/Stock inicial/i), '5');
    expect(screen.getByLabelText(/Costo unitario/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Guardar ingrediente/i }));
    expect(screen.getByText(/El costo unitario debe ser mayor a cero/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/Stock inicial/i));
    await user.type(screen.getByLabelText(/Stock inicial/i), '0');
    await user.click(screen.getByRole('button', { name: /Guardar ingrediente/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith({
        name: 'Sal fina',
        unit: 'kg',
        initialStock: 0,
        unitCost: null,
      });
    });
  });

  it('locks unit editing when batches exist and supports discontinue and reactivate', async () => {
    vi.spyOn(inventoryApi, 'listAdminIngredients').mockImplementation(async (status) => {
      if (status === 'DISCONTINUED') return [DISCONTINUED_PEPPER];
      return [ACTIVE_TOMATO];
    });
    const updateSpy = vi
      .spyOn(inventoryApi, 'updateAdminIngredient')
      .mockResolvedValue({ ...ACTIVE_TOMATO, name: 'Tomate perita' });
    const discontinueSpy = vi
      .spyOn(inventoryApi, 'discontinueAdminIngredient')
      .mockResolvedValue({ ...ACTIVE_TOMATO, status: 'DISCONTINUED' });
    const reactivateSpy = vi
      .spyOn(inventoryApi, 'reactivateAdminIngredient')
      .mockResolvedValue({ ...DISCONTINUED_PEPPER, status: 'ACTIVE' });
    const user = userEvent.setup();

    renderSection();

    await waitFor(() => {
      expect(screen.getByText('Tomate')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Editar Tomate/i }));
    expect(screen.getByLabelText(/Unidad de medida/i)).toBeDisabled();

    await user.clear(screen.getByLabelText(/Nombre del ingrediente/i));
    await user.type(screen.getByLabelText(/Nombre del ingrediente/i), 'Tomate perita');
    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('ing-1', { name: 'Tomate perita', unit: 'kg' });
    });

    await user.click(screen.getByRole('button', { name: /Discontinuar Tomate/i }));
    await waitFor(() => {
      expect(discontinueSpy).toHaveBeenCalledWith('ing-1');
    });

    await user.click(screen.getByRole('button', { name: 'Discontinuados' }));
    await waitFor(() => {
      expect(screen.getByText('Pimienta negra')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Reactivar Pimienta negra/i }));
    await waitFor(() => {
      expect(reactivateSpy).toHaveBeenCalledWith('ing-3');
    });
  });

  it('supports Ingresar stock and Ajustar stock (downward FIFO and upward with cost) and blocks DISCONTINUED stock actions', async () => {
    let currentTomato = { ...ACTIVE_TOMATO };
    vi.spyOn(inventoryApi, 'listAdminIngredients').mockImplementation(async (status) => {
      if (status === 'DISCONTINUED') return [DISCONTINUED_PEPPER];
      return [currentTomato];
    });
    const addBatchSpy = vi
      .spyOn(inventoryApi, 'addIngredientBatch')
      .mockImplementation(async () => {
        currentTomato = { ...currentTomato, totalStock: 15 };
        return currentTomato;
      });
    const adjustSpy = vi
      .spyOn(inventoryApi, 'adjustIngredientStock')
      .mockImplementation(async (_id, payload) => {
        currentTomato = { ...currentTomato, totalStock: payload.targetStock };
        return currentTomato;
      });
    const user = userEvent.setup();

    renderSection();

    await waitFor(() => {
      expect(screen.getByText('Tomate')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Ingresar stock para Tomate/i }));
    await user.type(screen.getByLabelText(/Cantidad a ingresar/i), '10');
    await user.type(screen.getByLabelText(/Costo unitario/i), '1400');
    await user.click(screen.getByRole('button', { name: /Confirmar ingreso/i }));

    await waitFor(() => {
      expect(addBatchSpy).toHaveBeenCalledWith('ing-1', { quantity: 10, unitCost: 1400 });
    });

    await user.click(screen.getByRole('button', { name: /Ajustar stock de Tomate/i }));
    await user.clear(screen.getByLabelText(/Nuevo stock total/i));
    await user.type(screen.getByLabelText(/Nuevo stock total/i), '-1');
    await user.click(screen.getByRole('button', { name: /Confirmar ajuste/i }));
    expect(screen.getByText(/El stock no puede ser menor a cero/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/Nuevo stock total/i));
    await user.type(screen.getByLabelText(/Nuevo stock total/i), '8');
    expect(screen.queryByLabelText(/Costo unitario de la diferencia/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Confirmar ajuste/i }));

    await waitFor(() => {
      expect(adjustSpy).toHaveBeenCalledWith('ing-1', { targetStock: 8, unitCost: null });
    });

    await user.click(screen.getByRole('button', { name: /Ajustar stock de Tomate/i }));
    await user.clear(screen.getByLabelText(/Nuevo stock total/i));
    await user.type(screen.getByLabelText(/Nuevo stock total/i), '12');
    expect(screen.getByLabelText(/Costo unitario de la diferencia/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Costo unitario de la diferencia/i), '1500');
    await user.click(screen.getByRole('button', { name: /Confirmar ajuste/i }));

    await waitFor(() => {
      expect(adjustSpy).toHaveBeenCalledWith('ing-1', { targetStock: 12, unitCost: 1500 });
    });

    await user.click(screen.getByRole('button', { name: 'Discontinuados' }));
    await waitFor(() => {
      expect(screen.getByText('Pimienta negra')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Ingresar stock para Pimienta negra/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Ajustar stock de Pimienta negra/i })).toBeDisabled();
  });
});
