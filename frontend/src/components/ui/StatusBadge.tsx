import React from 'react';

export type StatusBadgeVariant = 'accent' | 'success' | 'neutral' | 'warning';

interface StatusBadgeProps {
  variant?: StatusBadgeVariant;
  dot?: boolean;
  dotColorClass?: string;
  children: React.ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<StatusBadgeVariant, string> = {
  accent: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  success: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
  neutral: 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]',
  warning: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
};

const DEFAULT_DOT_CLASSES: Record<StatusBadgeVariant, string> = {
  accent: 'bg-[#2563EB]',
  success: 'bg-[#16A34A]',
  neutral: 'bg-[#64748B]',
  warning: 'bg-[#D97706]',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  variant = 'neutral',
  dot = false,
  dotColorClass,
  children,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide border ${VARIANT_CLASSES[variant]} ${className}`.trim()}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColorClass ?? DEFAULT_DOT_CLASSES[variant]}`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
};
