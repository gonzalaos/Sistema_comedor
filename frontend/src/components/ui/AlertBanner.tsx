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
      ? 'border-red-200 bg-red-50 text-red-900'
      : 'border-amber-200/70 bg-amber-50 text-amber-900';

  const Icon = role === 'status' ? Info : WarningCircle;
  const iconColor = variant === 'error' ? 'text-red-600' : 'text-[#B45309]';

  return (
    <div
      role={role}
      className={`flex items-start gap-3 p-4 rounded-xl border text-sm shadow-sm ${styles} ${className}`.trim()}
    >
      <Icon size={20} weight="fill" className={`shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
};
