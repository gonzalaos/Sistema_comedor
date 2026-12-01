import React from 'react';

export type StatusBadgeVariant = 'accent' | 'success' | 'neutral' | 'warning';

interface StatusBadgeProps {
  variant?: StatusBadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<StatusBadgeVariant, string> = {
  accent: 'bg-amber-500/10 text-[#B45309] border-amber-600/20',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  neutral: 'bg-stone-100 text-stone-600 border-stone-200/70',
  warning: 'bg-amber-50 text-amber-900 border-amber-200/80',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  variant = 'neutral',
  children,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide border ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
