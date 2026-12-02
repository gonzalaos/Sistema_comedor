import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { AppLayout } from './components/AppLayout';
import { RegisterPage } from './auth/RegisterPage';
import { LoginPage } from './auth/LoginPage';
import { StaffLoginPage } from './auth/StaffLoginPage';
import { EstablishmentSelectPage } from './establishments/EstablishmentSelectPage';
import { DinerHomePage } from './establishments/DinerHomePage';
import { StaffLandingShell } from './staff/StaffLandingShell';
import { DesignSystemPage } from './design-system/DesignSystemPage';
import {
  DevPreviewSwitcher,
  MOCK_DINER_PROFILE,
  MOCK_STAFF_PROFILES,
  PreviewSessionProvider,
} from './dev/DevPreview';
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
                    <StaffLandingShell role="ADMIN" contextEndpoint="/admin/context" />
                  </RequireStaffRole>
                }
              />
              <Route
                path="/kitchen"
                element={
                  <RequireStaffRole allowedRole="CHEF">
                    <StaffLandingShell role="CHEF" contextEndpoint="/kitchen/context" />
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
                        <StaffLandingShell role="ADMIN" contextEndpoint="/admin/context" />
                      </PreviewSessionProvider>
                    }
                  />
                  <Route
                    path="/preview/kitchen"
                    element={
                      <PreviewSessionProvider profile={MOCK_STAFF_PROFILES.CHEF}>
                        <StaffLandingShell role="CHEF" contextEndpoint="/kitchen/context" />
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
            {isDevPreview && <DevPreviewSwitcher />}
          </AppLayout>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
