import React from 'react';
import { Info, WarningCircle } from '@phosphor-icons/react';

interface AlertBannerProps {
  message: string;
  variant?: 'warning' | 'error';
  role?: 'alert' | 'status';
  className?: string;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({
  message,
  variant = 'warning',
  role = 'alert',
  className = '',
}) => {
  const styles =
    variant === 'error'
      ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
      : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]';

  const Icon = role === 'status' ? Info : WarningCircle;
  const iconColor = variant === 'error' ? 'text-[#DC2626]' : 'text-[#D97706]';

  return (
    <div
      role={role}
      className={`flex items-start gap-3 p-3.5 rounded-lg border text-sm ${styles} ${className}`.trim()}
    >
      <Icon size={20} weight="fill" className={`shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
};
