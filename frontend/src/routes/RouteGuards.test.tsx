import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '../auth/AuthContext';
import { PublicOnlyRoute, RequireDinerAuth, RequireEstablishment, RequireStaffRole } from './RouteGuards';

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

  describe('Staff RouteGuards', () => {
    it('redirects authenticated Staff from /staff/login to their role home route', () => {
      localStorage.setItem('auth_token', 'staff-jwt');
      localStorage.setItem(
        'auth_profile',
        JSON.stringify({
          id: 'staff-1',
          email: 'chef.dev@comedor.local',
          role: 'CHEF',
          establishment: { id: 'est-1', name: 'Comedor Central', open: true },
        })
      );

      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/staff/login']}>
            <Routes>
              <Route
                path="/staff/login"
                element={
                  <PublicOnlyRoute>
                    <div>Login Personal</div>
                  </PublicOnlyRoute>
                }
              />
              <Route path="/kitchen" element={<div>Panel Cocina</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      expect(screen.getByText('Panel Cocina')).toBeInTheDocument();
      expect(screen.queryByText('Login Personal')).not.toBeInTheDocument();
    });

    it('redirects unauthenticated visitors from RequireStaffRole to /staff/login', () => {
      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin']}>
            <Routes>
              <Route
                path="/admin"
                element={
                  <RequireStaffRole allowedRole="ADMIN">
                    <div>Panel Admin</div>
                  </RequireStaffRole>
                }
              />
              <Route path="/staff/login" element={<div>Login Personal</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      expect(screen.getByText('Login Personal')).toBeInTheDocument();
    });

    it('redirects cross-role Staff and Diners from RequireStaffRole to their own home route', () => {
      localStorage.setItem('auth_token', 'staff-jwt');
      localStorage.setItem(
        'auth_profile',
        JSON.stringify({
          id: 'staff-2',
          email: 'counter.dev@comedor.local',
          role: 'COUNTER_MANAGER',
          establishment: { id: 'est-1', name: 'Comedor Central', open: true },
        })
      );

      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin']}>
            <Routes>
              <Route
                path="/admin"
                element={
                  <RequireStaffRole allowedRole="ADMIN">
                    <div>Panel Admin</div>
                  </RequireStaffRole>
                }
              />
              <Route path="/counter" element={<div>Panel Mostrador</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      expect(screen.getByText('Panel Mostrador')).toBeInTheDocument();
    });

    it('routes unknown paths (*) for authenticated Staff to their role home without loops', () => {
      localStorage.setItem('auth_token', 'staff-jwt');
      localStorage.setItem(
        'auth_profile',
        JSON.stringify({
          id: 'staff-1',
          email: 'chef.dev@comedor.local',
          role: 'CHEF',
          establishment: { id: 'est-1', name: 'Comedor Central', open: true },
        })
      );

      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/ruta-inexistente']}>
            <Routes>
              <Route
                path="/"
                element={
                  <RequireDinerAuth>
                    <div>Home del Comedor</div>
                  </RequireDinerAuth>
                }
              />
              <Route path="/kitchen" element={<div>Panel Cocina</div>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      expect(screen.getByText('Panel Cocina')).toBeInTheDocument();
    });

    it('redirects self-demoted ADMIN immediately from /admin to /kitchen via updateSessionRole', async () => {
      const user = userEvent.setup();
      localStorage.setItem('auth_token', 'staff-jwt');
      localStorage.setItem(
        'auth_profile',
        JSON.stringify({
          id: 'admin-1',
          email: 'admin.dev@comedor.local',
          role: 'ADMIN',
          establishment: { id: 'est-1', name: 'Comedor Central', open: true },
        })
      );

      const AdminDemoteButton = () => {
        const { updateSessionRole } = useAuth();
        return (
          <button type="button" onClick={() => updateSessionRole('CHEF')}>
            Degradar a Chef
          </button>
        );
      };

      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin']}>
            <Routes>
              <Route
                path="/admin"
                element={
                  <RequireStaffRole allowedRole="ADMIN">
                    <AdminDemoteButton />
                  </RequireStaffRole>
                }
              />
              <Route
                path="/kitchen"
                element={
                  <RequireStaffRole allowedRole="CHEF">
                    <div>Panel Cocina</div>
                  </RequireStaffRole>
                }
              />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      await user.click(screen.getByRole('button', { name: 'Degradar a Chef' }));

      await waitFor(() => {
        expect(screen.getByText('Panel Cocina')).toBeInTheDocument();
      });
    });

    it('redirects staff member when window focus syncs updated role from /api/v1/staff/me', async () => {
      localStorage.setItem('auth_token', 'staff-jwt');
      localStorage.setItem(
        'auth_profile',
        JSON.stringify({
          id: 'staff-2',
          email: 'chef.dev@comedor.local',
          role: 'CHEF',
          establishment: { id: 'est-1', name: 'Comedor Central', open: true },
        })
      );

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          id: 'staff-2',
          email: 'chef.dev@comedor.local',
          role: 'COUNTER_MANAGER',
          establishment: { id: 'est-1', name: 'Comedor Central', open: true },
        }),
      });

      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/kitchen']}>
            <Routes>
              <Route
                path="/kitchen"
                element={
                  <RequireStaffRole allowedRole="CHEF">
                    <div>Panel Cocina</div>
                  </RequireStaffRole>
                }
              />
              <Route
                path="/counter"
                element={
                  <RequireStaffRole allowedRole="COUNTER_MANAGER">
                    <div>Panel Mostrador</div>
                  </RequireStaffRole>
                }
              />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      expect(screen.getByText('Panel Cocina')).toBeInTheDocument();

      window.dispatchEvent(new Event('focus'));

      await waitFor(() => {
        expect(screen.getByText('Panel Mostrador')).toBeInTheDocument();
      });
    });
  });
});
