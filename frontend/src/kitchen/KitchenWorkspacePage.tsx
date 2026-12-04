import React from 'react';
import { AppLayout } from '../components/AppLayout';

export const KitchenWorkspacePage: React.FC = () => {
  return (
    <AppLayout>
      <div className="min-h-[100dvh] bg-[#F8FAFC] px-4 py-8 text-[#0F172A]">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-2xl font-bold tracking-tight">Cocina</h1>
          <p className="mt-2 text-sm text-[#475569]">
            Espacio de trabajo de cocina en preparación.
          </p>
        </div>
      </div>
    </AppLayout>
  );
};
