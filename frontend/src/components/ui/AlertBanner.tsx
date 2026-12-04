import React from 'react';
import { CheckCircle, Info, WarningCircle, XCircle } from '@phosphor-icons/react';

interface AlertBannerProps {
  message: string;
  variant?: 'warning' | 'error' | 'success';
  role?: 'alert' | 'status';
  onDismiss?: () => void;
  dismissLabel?: string;
  className?: string;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({
  message,
  variant = 'warning',
  role = 'alert',
  onDismiss,
  dismissLabel = 'Cerrar aviso',
  className = '',
}) => {
  const styles =
    variant === 'error'
      ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
      : variant === 'success'
        ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]'
        : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]';

  const Icon =
    variant === 'success' ? CheckCircle : role === 'status' ? Info : WarningCircle;
  const iconColor =
    variant === 'error'
      ? 'text-[#DC2626]'
      : variant === 'success'
        ? 'text-[#16A34A]'
        : 'text-[#D97706]';

  return (
    <div
      role={role}
      className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border text-sm ${styles} ${className}`.trim()}
    >
      <div className="flex items-start gap-3">
        <Icon size={20} weight="fill" className={`shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={dismissLabel}
          className="min-h-[44px] min-w-[44px] -my-2 -mr-2 inline-flex items-center justify-center rounded-lg opacity-80 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 cursor-pointer shrink-0"
        >
          <XCircle size={18} weight="fill" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};
