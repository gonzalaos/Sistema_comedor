import React from 'react';
import { MotionConfig } from 'framer-motion';

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] bg-[#FAF9F6] text-[#18181B] flex flex-col font-sans selection:bg-[#B45309]/10 selection:text-[#B45309]">
        <main className="flex-1 w-full flex flex-col">
          {children}
        </main>
      </div>
    </MotionConfig>
  );
};
