import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DishReadOnlyDetail } from './DishReadOnlyDetail';
import { KitchenDishDetail } from '../services/dishApi';

describe('DishReadOnlyDetail', () => {
  it('renders full read-only dish details including Sin stock and Discontinuado badges with zero mutation or cost UI', () => {
    const onBack = vi.fn();
    const dish: KitchenDishDetail = {
      id: 'dish-9',
      name: 'Milanesa napolitana',
      description: 'Con salsa de tomate casera, mozzarella y puré.',
      status: 'PENDING_REVIEW',
      photoUrl: '/api/v1/media/dishes/img-9',
      ingredients: [
        {
          ingredientId: 'ing-1',
          ingredientName: 'Papa',
          unit: 'kg',
          unitLabel: 'kg',
          quantity: 0.3,
          ingredientStatus: 'ACTIVE',
          totalStock: 0,
          outOfStock: true,
        },
        {
          ingredientId: 'ing-2',
          ingredientName: 'Tomate perita',
          unit: 'kg',
          unitLabel: 'kg',
          quantity: 0.15,
          ingredientStatus: 'DISCONTINUED',
          totalStock: 2,
          outOfStock: false,
        },
      ],
      createdAt: '2026-12-06T14:00:00Z',
      updatedAt: '2026-12-06T14:30:00Z',
    };

    render(<DishReadOnlyDetail dish={dish} onBack={onBack} />);

    expect(screen.getByText('Milanesa napolitana')).toBeInTheDocument();
    expect(screen.getByText('Pendiente de revisión')).toBeInTheDocument();
    expect(screen.getByAltText('Milanesa napolitana')).toHaveAttribute(
      'src',
      '/api/v1/media/dishes/img-9'
    );
    expect(screen.getByText('Papa')).toBeInTheDocument();
    expect(screen.getByText('Sin stock')).toBeInTheDocument();
    expect(screen.getByText('Tomate perita')).toBeInTheDocument();
    expect(screen.getByText('Discontinuado')).toBeInTheDocument();

    expect(screen.queryByRole('button', { name: /guardar/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /eliminar/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /retirar/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/costo/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /volver a recetas/i }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
