import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext';
import { PublicOnlyRoute, RequireDinerAuth, RequireEstablishment } from './RouteGuards';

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
      localStorage.setItem('auth_token', 'valid-jwt');
      localStorage.setItem(
        'auth_profile',
        JSON.stringify({
          id: 'user-1',
          email: 'diner@mail.com',
          role: 'DINER',
          activeEstablishment: null,
          staleEstablishmentCleared: false,
        })
      );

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
              <Route path="/establishments" element={<div>Lista de Establecimientos</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      expect(screen.getByText('Lista de Establecimientos')).toBeInTheDocument();
      expect(screen.queryByText('Formulario Login')).not.toBeInTheDocument();
    });

    it('redirects to / when user is authenticated with an active venue', () => {
      localStorage.setItem('auth_token', 'valid-jwt');
      localStorage.setItem(
        'auth_profile',
        JSON.stringify({
          id: 'user-1',
          email: 'diner@mail.com',
          role: 'DINER',
          activeEstablishment: { id: 'est-1', name: 'Comedor Central', open: true },
          staleEstablishmentCleared: false,
        })
      );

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
      localStorage.setItem('auth_token', 'valid-jwt');
      localStorage.setItem(
        'auth_profile',
        JSON.stringify({
          id: 'user-1',
          email: 'diner@mail.com',
          role: 'DINER',
          activeEstablishment: null,
          staleEstablishmentCleared: false,
        })
      );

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

      expect(screen.getByText('Lista de Establecimientos')).toBeInTheDocument();
    });
  });

  describe('RequireEstablishment', () => {
    it('redirects user without active establishment to /establishments', () => {
      localStorage.setItem('auth_token', 'valid-jwt');
      localStorage.setItem(
        'auth_profile',
        JSON.stringify({
          id: 'user-1',
          email: 'diner@mail.com',
          role: 'DINER',
          activeEstablishment: null,
          staleEstablishmentCleared: false,
        })
      );

      render(
        <AuthProvider>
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
      localStorage.setItem('auth_token', 'valid-jwt');
      localStorage.setItem(
        'auth_profile',
        JSON.stringify({
          id: 'user-1',
          email: 'diner@mail.com',
          role: 'DINER',
          activeEstablishment: { id: 'est-1', name: 'Comedor Central', open: true },
          staleEstablishmentCleared: false,
        })
      );

      render(
        <AuthProvider>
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
