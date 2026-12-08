import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext';
import { KitchenWorkspacePage } from './KitchenWorkspacePage';
import * as apiClientModule from '../api/apiClient';
import { ApiError } from '../api/apiClient';
import * as inventoryApi from '../services/inventoryApi';
import * as dishApi from '../services/dishApi';

const KITCHEN_PROFILE = {
  id: 'chef-1',
  email: 'chef@comedor-central.com',
  role: 'CHEF',
  establishment: { id: 'est-1', name: 'Comedor Central', open: true },
};

const ACTIVE_ITEMS: inventoryApi.KitchenIngredient[] = [
  { id: 'ing-1', name: 'Tomate', unit: 'kg', totalStock: 8 },
  { id: 'ing-2', name: 'Albahaca', unit: 'g', totalStock: 0 },
];

describe('KitchenWorkspacePage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  const renderKitchen = () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    localStorage.setItem('auth_token', 'chef-jwt');
    localStorage.setItem('auth_profile', JSON.stringify(KITCHEN_PROFILE));

    return render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/kitchen']}>
            <Routes>
              <Route path="/kitchen" element={<KitchenWorkspacePage />} />
              <Route path="/staff/login" element={<div>Login Personal</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );
  };

  it('renders loading skeleton, prepared kitchen nav, active catalog with Sin stock badge, and no cost/mutation UI', async () => {
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue(KITCHEN_PROFILE);
    vi.spyOn(inventoryApi, 'listKitchenIngredients').mockResolvedValue(ACTIVE_ITEMS);

    renderKitchen();

    expect(screen.getByTestId('kitchen-loading-skeleton')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Tomate')).toBeInTheDocument();
    });

    expect(screen.getByText('Comedor Central')).toBeInTheDocument();
    const desktopNav = screen.getByRole('navigation', { name: 'Navegación de cocina' });
    expect(within(desktopNav).getByRole('button', { name: /Ingredientes/i })).toHaveAttribute('aria-current', 'page');
    expect(within(desktopNav).getByText(/Recetas/i)).toBeInTheDocument();
    expect(within(desktopNav).getByText(/Pedidos/i)).toBeInTheDocument();

    const tomatoRow = screen.getByTestId('kitchen-ingredient-ing-1');
    expect(within(tomatoRow).getByText('8')).toBeInTheDocument();
    expect(within(tomatoRow).getByText('kg')).toBeInTheDocument();
    expect(within(tomatoRow).getByText('Disponible')).toBeInTheDocument();

    const basilRow = screen.getByTestId('kitchen-ingredient-ing-2');
    expect(within(basilRow).getByText('0')).toBeInTheDocument();
    expect(within(basilRow).getByText('Sin stock')).toBeInTheDocument();

    expect(screen.queryByRole('button', { name: /Nuevo ingrediente/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ingresar stock/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Costo unitario/i)).not.toBeInTheDocument();
  });

  it('filters active ingredients by name and shows empty state when no match', async () => {
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue(KITCHEN_PROFILE);
    vi.spyOn(inventoryApi, 'listKitchenIngredients').mockResolvedValue(ACTIVE_ITEMS);
    const user = userEvent.setup();

    renderKitchen();

    await waitFor(() => {
      expect(screen.getByText('Tomate')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/Buscar ingrediente/i);
    await user.type(searchInput, 'albah');
    expect(screen.queryByText('Tomate')).not.toBeInTheDocument();
    expect(screen.getByText('Albahaca')).toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, 'inexistente');
    expect(screen.getByText(/No hay ingredientes disponibles/i)).toBeInTheDocument();

    await user.clear(searchInput);
    await user.click(screen.getByRole('button', { name: /Sin stock \(1\)/i }));
    expect(screen.queryByText('Tomate')).not.toBeInTheDocument();
    expect(screen.getByText('Albahaca')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Disponibles \(1\)/i }));
    expect(screen.getByText('Tomate')).toBeInTheDocument();
    expect(screen.queryByText('Albahaca')).not.toBeInTheDocument();
  });

  it('handles catalog error with retry and supports Cerrar sesión', async () => {
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue(KITCHEN_PROFILE);
    vi.spyOn(inventoryApi, 'listKitchenIngredients')
      .mockRejectedValueOnce(
        new ApiError(500, {
          code: 'SERVER_ERROR',
          message: 'No pudimos cargar el catálogo de cocina.',
          timestamp: '',
        })
      )
      .mockResolvedValueOnce(ACTIVE_ITEMS);
    const user = userEvent.setup();

    renderKitchen();

    await waitFor(() => {
      expect(screen.getByText('No pudimos cargar el catálogo de cocina.')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Reintentar/i }));

    await waitFor(() => {
      expect(screen.getByText('Tomate')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Cerrar sesión/i }));
    await waitFor(() => {
      expect(screen.getByText('Login Personal')).toBeInTheDocument();
    });
  });

  it('enables the Recetas tab alongside Ingredientes while keeping Pedidos upcoming', async () => {
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue(KITCHEN_PROFILE);
    vi.spyOn(inventoryApi, 'listKitchenIngredients').mockResolvedValue(ACTIVE_ITEMS);
    vi.spyOn(dishApi, 'listKitchenDishes').mockResolvedValue([]);
    const user = userEvent.setup();

    renderKitchen();

    await waitFor(() => {
      expect(screen.getByText('Tomate')).toBeInTheDocument();
    });

    const desktopNav = screen.getByRole('navigation', { name: 'Navegación de cocina' });
    const recipesTab = within(desktopNav).getByRole('button', { name: /Recetas/i });
    expect(recipesTab).toBeEnabled();
    expect(within(desktopNav).getByText(/Sprint 4/i)).toBeInTheDocument();

    await user.click(recipesTab);
    expect(recipesTab).toHaveAttribute('aria-current', 'page');
    expect(await screen.findByText(/Recetas y fichas de platos/i)).toBeInTheDocument();
  });
});
