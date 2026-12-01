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
      className={`w-full flex justify-center items-center rounded-xl bg-[#B45309] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#92400E] focus:outline-none focus:ring-2 focus:ring-[#B45309] focus:ring-offset-2 disabled:opacity-60 active:scale-[0.99] transition-all ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
};
