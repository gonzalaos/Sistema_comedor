import React from 'react';

export type StatusBadgeVariant = 'accent' | 'success' | 'neutral' | 'warning';

interface StatusBadgeProps {
  variant?: StatusBadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<StatusBadgeVariant, string> = {
  accent: 'bg-[#EFF6FF] text-[#16325B] border-[#BFDBFE]',
  success: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
  neutral: 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]',
  warning: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  variant = 'neutral',
  children,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide border ${VARIANT_CLASSES[variant]} ${className}`.trim()}
    >
      {children}
    </span>
  );
};
