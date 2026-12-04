import React from 'react';

export type SecondaryButtonVariant = 'default' | 'ghost-dark';

interface SecondaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: SecondaryButtonVariant;
}

const VARIANT_CLASSES: Record<SecondaryButtonVariant, string> = {
  default: 'border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A]',
  'ghost-dark': 'border-white/20 bg-white/10 hover:bg-white/20 text-[#F8FAFC]',
};

export const SecondaryButton: React.FC<SecondaryButtonProps> = ({
  variant = 'default',
  className = '',
  children,
  ...props
}) => {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border font-medium text-sm transition-[colors,transform] duration-150 shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/50 focus-visible:ring-offset-2 enabled:active:scale-[0.98] motion-reduce:enabled:active:scale-100 disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${VARIANT_CLASSES[variant]} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
};
