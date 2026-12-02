import React, { useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { Browsers, CaretDown, CaretUp } from '@phosphor-icons/react';
import { AuthProvider } from '../auth/AuthContext';
import { AuthUserProfile, DinerProfile, EstablishmentSummary, StaffProfile } from '../api/types';

const MOCK_ESTABLISHMENTS: EstablishmentSummary[] = [
  { id: 'est-1', name: 'Comedor Central', open: true },
  { id: 'est-2', name: 'Comedor Campus Norte', open: true },
  { id: 'est-3', name: 'Cafetería Facultad de Ingeniería', open: false },
];

export const MOCK_DINER_PROFILE: DinerProfile = {
  id: 'diner-preview',
  email: 'comensal.demo@universidad.edu',
  role: 'DINER',
  activeEstablishment: MOCK_ESTABLISHMENTS[0],
  staleEstablishmentCleared: false,
};

export const MOCK_STAFF_PROFILES: Record<'ADMIN' | 'CHEF' | 'COUNTER_MANAGER', StaffProfile> = {
  ADMIN: {
    id: 'staff-admin',
    email: 'admin@universidad.edu',
    role: 'ADMIN',
    establishment: MOCK_ESTABLISHMENTS[0],
  },
  CHEF: {
    id: 'staff-chef',
    email: 'cocina@universidad.edu',
    role: 'CHEF',
    establishment: MOCK_ESTABLISHMENTS[0],
  },
  COUNTER_MANAGER: {
    id: 'staff-counter',
    email: 'mostrador@universidad.edu',
    role: 'COUNTER_MANAGER',
    establishment: MOCK_ESTABLISHMENTS[0],
  },
};

export const PreviewSessionProvider: React.FC<{
  profile: AuthUserProfile;
  children: React.ReactNode;
}> = ({ profile, children }) => {
  const queryClient = useMemo(() => {
    const client = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: Infinity,
          retry: false,
          refetchOnMount: false,
          refetchOnWindowFocus: false,
        },
      },
    });
    client.setQueryData(['establishments'], MOCK_ESTABLISHMENTS);
    client.setQueryData(['staff', 'context', 'ADMIN'], MOCK_STAFF_PROFILES.ADMIN);
    client.setQueryData(['staff', 'context', 'CHEF'], MOCK_STAFF_PROFILES.CHEF);
    client.setQueryData(['staff', 'context', 'COUNTER_MANAGER'], MOCK_STAFF_PROFILES.COUNTER_MANAGER);
    return client;
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider initialProfile={profile} initialToken="preview-token">
        {children}
      </AuthProvider>
    </QueryClientProvider>
  );
};

const PREVIEW_ROUTES = [
  { path: '/login', label: 'Login comensal' },
  { path: '/register', label: 'Registro' },
  { path: '/staff/login', label: 'Login personal' },
  { path: '/preview/establishments', label: 'Comedores' },
  { path: '/preview/diner', label: 'Inicio comensal' },
  { path: '/preview/admin', label: 'Panel Admin' },
  { path: '/preview/kitchen', label: 'Panel Cocina' },
  { path: '/preview/counter', label: 'Panel Mostrador' },
  { path: '/design-system', label: 'Design System' },
];

export const DevPreviewSwitcher: React.FC = () => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const current = PREVIEW_ROUTES.find((r) => r.path === location.pathname)?.label ?? 'Vistas';

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {open && (
        <div className="w-56 rounded-lg border border-[#E2E8F0] bg-white p-1.5 shadow-lg">
          <p className="px-2.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
            Vistas (DEV)
          </p>
          <div className="flex flex-col gap-0.5">
            {PREVIEW_ROUTES.map((route) => {
              const active = location.pathname === route.path;
              return (
                <button
                  key={route.path}
                  type="button"
                  onClick={() => {
                    navigate(route.path);
                    setOpen(false);
                  }}
                  className={`flex items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#EFF6FF] text-[#2563EB] font-semibold'
                      : 'text-[#0F172A] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <span>{route.label}</span>
                  <span className="font-mono text-[10px] text-[#94A3B8]">{route.path.replace('/preview', '')}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-full border border-[#334155] bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-[#F8FAFC] shadow-md hover:bg-[#1E293B] transition-colors"
      >
        <Browsers size={15} weight="bold" className="text-[#60A5FA]" aria-hidden="true" />
        <span>{current}</span>
        {open ? <CaretDown size={13} aria-hidden="true" /> : <CaretUp size={13} aria-hidden="true" />}
      </button>
    </div>
  );
};
