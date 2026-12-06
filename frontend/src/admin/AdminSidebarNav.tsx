import React from 'react';
import {
  Buildings,
  ChartBar,
  Clock,
  ForkKnife,
  Package,
  UsersThree,
} from '@phosphor-icons/react';
import { StatusBadge } from '../components/ui/StatusBadge';

export type AdminSectionId = 'staff' | 'hours' | 'inventory';

interface AdminSidebarNavProps {
  establishmentName: string;
  isOpenNow: boolean;
  timezone?: string;
  activeSection: AdminSectionId;
  onSelectSection: (section: AdminSectionId) => void;
  staffCount?: number;
}

const UPCOMING_ITEMS = [
  { id: 'menu-review', label: 'Revisión de menú', sprint: 'Sprint 2', icon: ForkKnife },
  { id: 'reports', label: 'Reportes', sprint: 'Sprint 5', icon: ChartBar },
] as const;

export const AdminSidebarNav: React.FC<AdminSidebarNavProps> = ({
  establishmentName,
  isOpenNow,
  activeSection,
  onSelectSection,
  staffCount,
}) => {
  return (
    <aside
      aria-label="Navegación de administración"
      className="bg-white border-b md:border-b-0 md:border-r border-[#E2E8F0] px-4 py-5 md:py-6 flex flex-col gap-6"
    >
      <div className="pb-5 border-b border-[#E2E8F0] space-y-2.5">
        <div className="flex items-start gap-2.5">
          <Buildings size={20} weight="duotone" className="text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#0F172A] leading-snug truncate">{establishmentName}</p>
            <p className="text-xs font-medium text-[#475569] mt-0.5">Administrador</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge variant={isOpenNow ? 'success' : 'neutral'} dot>
            {isOpenNow ? 'Abierto' : 'Cerrado'}
          </StatusBadge>
        </div>
      </div>

      <nav aria-label="Módulos activos" className="flex flex-col gap-1.5">
        <span className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
          Operación actual
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-1.5">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onSelectSection('staff')}
            aria-current={activeSection === 'staff' ? 'page' : undefined}
            className={`min-h-[44px] w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 active:scale-[0.99] motion-reduce:active:scale-100 cursor-pointer ${
              activeSection === 'staff'
                ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <UsersThree size={18} weight={activeSection === 'staff' ? 'fill' : 'regular'} aria-hidden="true" />
              <span className="truncate">Personal y roles</span>
            </span>
            {typeof staffCount === 'number' && (
              <span className="font-mono text-xs tabular-nums px-2 py-0.5 rounded-full bg-white/80 border border-[#E2E8F0] text-[#0F172A]">
                {staffCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onSelectSection('hours')}
            aria-current={activeSection === 'hours' ? 'page' : undefined}
            className={`min-h-[44px] w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 active:scale-[0.99] motion-reduce:active:scale-100 cursor-pointer ${
              activeSection === 'hours'
                ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Clock size={18} weight={activeSection === 'hours' ? 'fill' : 'regular'} aria-hidden="true" />
              <span className="truncate">Días y horarios</span>
            </span>
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onSelectSection('inventory')}
            aria-current={activeSection === 'inventory' ? 'page' : undefined}
            className={`min-h-[44px] w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 active:scale-[0.99] motion-reduce:active:scale-100 cursor-pointer ${
              activeSection === 'inventory'
                ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Package size={18} weight={activeSection === 'inventory' ? 'fill' : 'regular'} aria-hidden="true" />
              <span className="truncate">Inventario</span>
            </span>
          </button>
        </div>
      </nav>

      <div className="hidden md:flex flex-col gap-1 pt-2 border-t border-[#E2E8F0]">
        <span className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
          Próximos módulos
        </span>
        {UPCOMING_ITEMS.map(({ id, label, sprint, icon: Icon }) => (
          <div
            key={id}
            aria-disabled="true"
            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm text-[#475569] select-none"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Icon size={17} aria-hidden="true" />
              <span className="truncate">{label}</span>
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[#475569]">{sprint}</span>
          </div>
        ))}
      </div>
    </aside>
  );
};
