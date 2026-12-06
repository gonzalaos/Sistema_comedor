import React, { Suspense, lazy } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { AppLayout } from './components/AppLayout';
import { RegisterPage } from './auth/RegisterPage';
import { LoginPage } from './auth/LoginPage';
import { StaffLoginPage } from './auth/StaffLoginPage';
import {
  DevPreviewSwitcher,
  MOCK_DINER_PROFILE,
  MOCK_STAFF_PROFILES,
  PreviewSessionProvider,
} from './dev/DevPreview';

const EstablishmentSelectPage = lazy(() =>
  import('./establishments/EstablishmentSelectPage').then((m) => ({
    default: m.EstablishmentSelectPage,
  }))
);
const DinerHomePage = lazy(() =>
  import('./establishments/DinerHomePage').then((m) => ({
    default: m.DinerHomePage,
  }))
);
const StaffLandingShell = lazy(() =>
  import('./staff/StaffLandingShell').then((m) => ({
    default: m.StaffLandingShell,
  }))
);
const AdminWorkspacePage = lazy(() =>
  import('./admin/AdminWorkspacePage').then((m) => ({
    default: m.AdminWorkspacePage,
  }))
);
const KitchenWorkspacePage = lazy(() =>
  import('./kitchen/KitchenWorkspacePage').then((m) => ({
    default: m.KitchenWorkspacePage,
  }))
);
const DesignSystemPage = lazy(() =>
  import('./design-system/DesignSystemPage').then((m) => ({
    default: m.DesignSystemPage,
  }))
);
import {
  PublicOnlyRoute,
  RequireDinerAuth,
  RequireEstablishment,
  RequireStaffRole,
} from './routes/RouteGuards';

const isDevPreview = Boolean(
  (import.meta as unknown as { env?: { DEV?: boolean; MODE?: string } }).env?.DEV &&
    (import.meta as unknown as { env?: { MODE?: string } }).env?.MODE !== 'test'
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppLayout>
            <Suspense fallback={<div className="min-h-[100dvh] bg-[#F8FAFC]" aria-busy="true" />}>
              <Routes>
              <Route
                path="/register"
                element={
                  <PublicOnlyRoute>
                    <RegisterPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <LoginPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/staff/login"
                element={
                  <PublicOnlyRoute>
                    <StaffLoginPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <RequireStaffRole allowedRole="ADMIN">
                    <AdminWorkspacePage />
                  </RequireStaffRole>
                }
              />
              <Route
                path="/kitchen"
                element={
                  <RequireStaffRole allowedRole="CHEF">
                    <KitchenWorkspacePage />
                  </RequireStaffRole>
                }
              />
              <Route
                path="/counter"
                element={
                  <RequireStaffRole allowedRole="COUNTER_MANAGER">
                    <StaffLandingShell role="COUNTER_MANAGER" contextEndpoint="/counter/context" />
                  </RequireStaffRole>
                }
              />
              <Route
                path="/establishments"
                element={
                  <RequireDinerAuth>
                    <EstablishmentSelectPage />
                  </RequireDinerAuth>
                }
              />
              <Route
                path="/"
                element={
                  <RequireDinerAuth>
                    <RequireEstablishment>
                      <DinerHomePage />
                    </RequireEstablishment>
                  </RequireDinerAuth>
                }
              />
              {isDevPreview && (
                <>
                  <Route path="/design-system" element={<DesignSystemPage />} />
                  <Route
                    path="/preview/establishments"
                    element={
                      <PreviewSessionProvider profile={MOCK_DINER_PROFILE}>
                        <EstablishmentSelectPage />
                      </PreviewSessionProvider>
                    }
                  />
                  <Route
                    path="/preview/diner"
                    element={
                      <PreviewSessionProvider profile={MOCK_DINER_PROFILE}>
                        <DinerHomePage />
                      </PreviewSessionProvider>
                    }
                  />
                  <Route
                    path="/preview/admin"
                    element={
                      <PreviewSessionProvider profile={MOCK_STAFF_PROFILES.ADMIN}>
                        <AdminWorkspacePage />
                      </PreviewSessionProvider>
                    }
                  />
                  <Route
                    path="/preview/kitchen"
                    element={
                      <PreviewSessionProvider profile={MOCK_STAFF_PROFILES.CHEF}>
                        <KitchenWorkspacePage />
                      </PreviewSessionProvider>
                    }
                  />
                  <Route
                    path="/preview/counter"
                    element={
                      <PreviewSessionProvider profile={MOCK_STAFF_PROFILES.COUNTER_MANAGER}>
                        <StaffLandingShell role="COUNTER_MANAGER" contextEndpoint="/counter/context" />
                      </PreviewSessionProvider>
                    }
                  />
                </>
              )}
              <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
            {isDevPreview && <DevPreviewSwitcher />}
          </AppLayout>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
