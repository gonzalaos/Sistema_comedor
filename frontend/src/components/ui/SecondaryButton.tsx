import React from 'react';

interface SecondaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export const SecondaryButton: React.FC<SecondaryButtonProps> = ({
  className = '',
  children,
  ...props
}) => {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] font-medium text-sm transition-colors shadow-2xs active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
};
