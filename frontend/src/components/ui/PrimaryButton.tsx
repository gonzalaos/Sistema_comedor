import React from 'react';
import { CircleNotch } from '@phosphor-icons/react';

interface PrimaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  isLoading?: boolean;
  fullWidth?: boolean;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  children,
  isLoading = false,
  fullWidth = true,
  disabled,
  className = '',
  type = 'submit',
  ...props
}) => {
  const isDisabled = Boolean(disabled || isLoading);
  const widthClass = fullWidth ? 'w-full' : 'w-auto';

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={`${widthClass} flex justify-center items-center rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 disabled:bg-[#CBD5E1] disabled:text-[#334155] disabled:cursor-not-allowed active:scale-[0.99] motion-reduce:active:scale-100 transition-colors cursor-pointer ${className}`.trim()}
      {...props}
    >
      {isLoading && (
        <CircleNotch
          size={16}
          weight="bold"
          className="animate-spin motion-reduce:animate-none shrink-0"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
};
