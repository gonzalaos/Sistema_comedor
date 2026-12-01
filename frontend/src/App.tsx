import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { AppLayout } from './components/AppLayout';
import { RegisterPage } from './auth/RegisterPage';
import { LoginPage } from './auth/LoginPage';
import { EstablishmentSelectPage } from './establishments/EstablishmentSelectPage';
import { DinerHomePage } from './establishments/DinerHomePage';
import { PublicOnlyRoute, RequireDinerAuth, RequireEstablishment } from './routes/RouteGuards';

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
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppLayout>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
