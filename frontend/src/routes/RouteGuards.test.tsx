import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from '../auth/AuthContext';
import { PublicOnlyRoute, RequireDinerAuth, RequireEstablishment } from './RouteGuards';
import { useEffect } from 'react';

const SetupAuthHelper = ({
  token,
  role = 'DINER',
  hasEstablishment = false,
  expiredNotice = null,
}: {
  token?: string | null;
  role?: 'DINER' | 'ADMIN';
  hasEstablishment?: boolean;
  expiredNotice?: string | null;
}) => {
  const { login } = useAuth();
  useEffect(() => {
    if (token) {
      login(token, {
        id: 'user-1',
        email: 'diner@mail.com',
        role: role as any,
        activeEstablishment: hasEstablishment
          ? { id: 'est-1', name: 'Comedor Central', open: true }
          : null,
        staleEstablishmentCleared: false,
      });
    }
  }, [token, role, hasEstablishment, login]);

  return null;
};

describe('RouteGuards', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('PublicOnlyRoute', () => {
    it('renders children when user is unauthenticated', () => {
      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/login']}>
            <Routes>
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <div>Formulario Login</div>
                  </PublicOnlyRoute>
                }
              />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      expect(screen.getByText('Formulario Login')).toBeInTheDocument();
    });

    it('redirects to /establishments when user is authenticated with no active venue', () => {
      render(
        <AuthProvider>
          <SetupAuthHelper token="valid-token" hasEstablishment={false} />
          <MemoryRouter initialEntries={['/login']}>
            <Routes>
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <div>Formulario Login</div>
                  </PublicOnlyRoute>
                }
              />
              <Route path="/establishments" element={<div>Lista de Establecimientos</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      expect(screen.getByText('Lista de Establecimientos')).toBeInTheDocument();
      expect(screen.queryByText('Formulario Login')).not.toBeInTheDocument();
    });

    it('redirects to / when user is authenticated with an active venue', () => {
      render(
        <AuthProvider>
          <SetupAuthHelper token="valid-token" hasEstablishment={true} />
          <MemoryRouter initialEntries={['/login']}>
            <Routes>
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <div>Formulario Login</div>
                  </PublicOnlyRoute>
                }
              />
              <Route path="/" element={<div>Home del Comedor</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      expect(screen.getByText('Home del Comedor')).toBeInTheDocument();
      expect(screen.queryByText('Formulario Login')).not.toBeInTheDocument();
    });
  });

  describe('RequireDinerAuth', () => {
    it('redirects unauthenticated users to /login', () => {
      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/establishments']}>
            <Routes>
              <Route
                path="/establishments"
                element={
                  <RequireDinerAuth>
                    <div>Lista de Establecimientos</div>
                  </RequireDinerAuth>
                }
              />
              <Route path="/login" element={<div>Formulario Login</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      expect(screen.getByText('Formulario Login')).toBeInTheDocument();
      expect(screen.queryByText('Lista de Establecimientos')).not.toBeInTheDocument();
    });

    it('allows access to authenticated DINER user', () => {
      render(
        <AuthProvider>
          <SetupAuthHelper token="valid-token" role="DINER" />
          <MemoryRouter initialEntries={['/establishments']}>
            <Routes>
              <Route
                path="/establishments"
                element={
                  <RequireDinerAuth>
                    <div>Lista de Establecimientos</div>
                  </RequireDinerAuth>
                }
              />
              <Route path="/login" element={<div>Formulario Login</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      expect(screen.getByText('Lista de Establecimientos')).toBeInTheDocument();
    });
  });

  describe('RequireEstablishment', () => {
    it('redirects authenticated user without active establishment to /establishments', () => {
      render(
        <AuthProvider>
          <SetupAuthHelper token="valid-token" role="DINER" hasEstablishment={false} />
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route
                path="/"
                element={
                  <RequireEstablishment>
                    <div>Home del Comedor</div>
                  </RequireEstablishment>
                }
              />
              <Route path="/establishments" element={<div>Lista de Establecimientos</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      expect(screen.getByText('Lista de Establecimientos')).toBeInTheDocument();
      expect(screen.queryByText('Home del Comedor')).not.toBeInTheDocument();
    });

    it('renders children when authenticated user has an active establishment', () => {
      render(
        <AuthProvider>
          <SetupAuthHelper token="valid-token" role="DINER" hasEstablishment={true} />
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route
                path="/"
                element={
                  <RequireEstablishment>
                    <div>Home del Comedor</div>
                  </RequireEstablishment>
                }
              />
              <Route path="/establishments" element={<div>Lista de Establecimientos</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      expect(screen.getByText('Home del Comedor')).toBeInTheDocument();
    });
  });
});
