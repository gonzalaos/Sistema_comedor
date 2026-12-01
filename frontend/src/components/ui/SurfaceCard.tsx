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
      className={`rounded-[2rem] bg-white border border-stone-200/80 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)] ${className}`}
    >
      {children}
    </div>
  );
};
