import React from 'react';
import { ArrowLeft, ImageSquare, LockSimple, WarningCircle } from '@phosphor-icons/react';
import { resolveMediaUrl } from '../api/apiClient';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { KitchenDishDetail } from '../services/dishApi';

interface DishReadOnlyDetailProps {
  dish: KitchenDishDetail;
  onBack: () => void;
}

export const DishReadOnlyDetail: React.FC<DishReadOnlyDetailProps> = ({ dish, onBack }) => {
  const photoUrl = resolveMediaUrl(dish.photoUrl);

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

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] truncate">{dish.name}</h2>
            <StatusBadge variant="neutral">Pendiente de revisión</StatusBadge>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
            <LockSimple size={14} aria-hidden="true" />
            <span>Solo lectura mientras el administrador revisa la ficha</span>
          </span>
        </div>
      </div>

      <SurfaceCard className="!rounded-lg p-5 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Descripción del plato
              </p>
              <p className="mt-1 text-sm text-[#0F172A] whitespace-pre-line">{dish.description}</p>
            </div>
          </div>

          <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-center">
            {photoUrl ? (
              <img src={photoUrl} alt={dish.name} className="h-full w-full object-cover object-center" />
            ) : (
              <ImageSquare size={32} className="text-[#94A3B8]" aria-hidden="true" />
            )}
          </div>
        </div>

        <div className="space-y-2.5 pt-4 border-t border-[#E2E8F0]">
          <h3 className="text-sm font-bold text-[#0F172A]">Ingredientes por porción</h3>
          <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-sm">
              <thead className="bg-[#F8FAFC] text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
                <tr>
                  <th className="px-4 py-2.5">Ingrediente</th>
                  <th className="px-4 py-2.5">Cantidad</th>
                  <th className="px-4 py-2.5">Unidad</th>
                  <th className="px-4 py-2.5">Disponibilidad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] bg-white">
                {dish.ingredients.map((item) => (
                  <tr
                    key={item.ingredientId}
                    className={item.ingredientStatus === 'DISCONTINUED' ? 'bg-[#FEF2F2]/60' : ''}
                  >
                    <td className="px-4 py-2.5 font-medium text-[#0F172A]">{item.ingredientName}</td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-[#0F172A]">
                      {item.quantity}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-[#475569]">
                      {item.unitLabel}
                    </td>
                    <td className="px-4 py-2.5">
                      {item.ingredientStatus === 'DISCONTINUED' ? (
                        <StatusBadge
                          variant="warning"
                          className="!bg-[#FEF2F2] !text-[#991B1B] !border-[#FECACA]"
                        >
                          <WarningCircle size={13} aria-hidden="true" />
                          <span>Discontinuado</span>
                        </StatusBadge>
                      ) : item.outOfStock ? (
                        <StatusBadge variant="warning">Sin stock</StatusBadge>
                      ) : (
                        <StatusBadge variant="success">Disponible</StatusBadge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </SurfaceCard>
    </div>
  );
};
