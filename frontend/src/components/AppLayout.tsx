import React from 'react';
import { MotionConfig } from 'framer-motion';

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] bg-[#F7F8FA] text-[#0F172A] flex flex-col font-sans selection:bg-[#2563EB]/15 selection:text-[#16325B]">
        <main className="flex-1 w-full flex flex-col">
          {children}
        </main>
      </div>
    </MotionConfig>
  );
};
