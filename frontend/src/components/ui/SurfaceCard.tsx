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
      className={`rounded-xl bg-white border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.06)] ${className}`.trim()}
    >
      {children}
    </div>
  );
};
