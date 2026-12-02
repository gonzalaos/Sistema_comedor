import React from 'react';
import { ForkKnife } from '@phosphor-icons/react';

interface TopBarProps {
  leftExtra?: React.ReactNode;
  rightContent?: React.ReactNode;
}

export const TopBar: React.FC<TopBarProps> = ({ leftExtra, rightContent }) => {
  return (
    <header className="h-16 bg-[#0F172A] text-[#F8FAFC] px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <ForkKnife size={22} weight="bold" className="text-[#60A5FA] shrink-0" aria-hidden="true" />
        <span className="font-bold tracking-tight text-base shrink-0">Sistema Comedor</span>
        {leftExtra}
      </div>
      {rightContent && <div className="flex items-center gap-3 shrink-0">{rightContent}</div>}
    </header>
  );
};
