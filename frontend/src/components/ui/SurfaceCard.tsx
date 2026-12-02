import React from 'react';

interface SurfaceCardProps {
  children: React.ReactNode;
  className?: string;
}

export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  children,
  className = '',
}) => {
  return (
    <div
      className={`rounded-2xl bg-white border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] ${className}`.trim()}
    >
      {children}
    </div>
  );
};
