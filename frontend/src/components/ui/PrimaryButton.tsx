import React from 'react';

interface PrimaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  children,
  className = '',
  type = 'submit',
  ...props
}) => {
  return (
    <button
      type={type}
      className={`w-full flex justify-center items-center rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2 disabled:opacity-60 active:scale-[0.99] transition-colors cursor-pointer ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
};
