import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import React from 'react';
import { AuthProvider, useAuth, getHomeRouteForUser } from './AuthContext';
import { StaffProfile, DinerProfile } from '../api/types';
import { apiClient } from '../api/apiClient';

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    React.createElement(AuthProvider, null, children)
  );

  it('initializes as unauthenticated when localStorage has no token', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.diner).toBeNull();
  });

  it('hydrates profile and sets token on login', async () => {
    const mockProfile = {
      id: 'diner-1',
      email: 'diner@mail.com',
      role: 'DINER' as const,
      activeEstablishment: null,
      staleEstablishmentCleared: false,
    };

    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.login('mock-jwt', mockProfile);
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.diner).toEqual(mockProfile);
    expect(localStorage.getItem('auth_token')).toBe('mock-jwt');
  });

  it('clears token and profile on logout', async () => {
    localStorage.setItem('auth_token', 'mock-jwt');
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.logout();
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.diner).toBeNull();
    expect(localStorage.getItem('auth_token')).toBeNull();
  });

  it('clears session and sets stale notice when stale establishment is cleared', async () => {
    const mockProfileWithStale = {
      id: 'diner-1',
      email: 'diner@mail.com',
      role: 'DINER' as const,
      activeEstablishment: null,
      staleEstablishmentCleared: true,
    };

    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.login('mock-jwt', mockProfileWithStale);
    });

    expect(result.current.staleNotice).toBe('El establecimiento seleccionado ya no está disponible.');
  });

  it('hydrates staff profile in sessionUser and maps role home routes', async () => {
    const staffProfile: StaffProfile = {
      id: 'staff-1',
      email: 'chef.dev@comedor.local',
      role: 'CHEF',
      establishment: { id: 'est-1', name: 'Comedor Central', open: true },
    };

    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.login('staff-jwt', staffProfile);
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.sessionUser).toEqual(staffProfile);
    expect(result.current.diner).toBeNull();
    expect(getHomeRouteForUser(staffProfile)).toBe('/kitchen');
    expect(getHomeRouteForUser({ ...staffProfile, role: 'ADMIN' })).toBe('/admin');
    expect(getHomeRouteForUser({ ...staffProfile, role: 'COUNTER_MANAGER' })).toBe('/counter');

    const dinerWithVenue: DinerProfile = {
      id: 'diner-1',
      email: 'diner@mail.com',
      role: 'DINER',
      activeEstablishment: { id: 'est-1', name: 'Comedor Central', open: true },
      staleEstablishmentCleared: false,
    };
    expect(getHomeRouteForUser(dinerWithVenue)).toBe('/');
    expect(getHomeRouteForUser({ ...dinerWithVenue, activeEstablishment: null })).toBe('/establishments');
  });

  it('updates staff role immediately via updateSessionRole and persists in localStorage', () => {
    const adminProfile: StaffProfile = {
      id: 'staff-1',
      email: 'admin.dev@comedor.local',
      role: 'ADMIN',
      establishment: { id: 'est-1', name: 'Comedor Central', open: true },
    };

    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.login('staff-jwt', adminProfile);
    });

    act(() => {
      result.current.updateSessionRole('CHEF');
    });

    expect((result.current.sessionUser as StaffProfile).role).toBe('CHEF');
    expect(JSON.parse(localStorage.getItem('auth_profile') || '{}').role).toBe('CHEF');
  });

  it('synchronizes staff role from GET /staff/me on refreshStaffProfile and on 403 forbidden responses', async () => {
    const chefProfile: StaffProfile = {
      id: 'staff-2',
      email: 'chef.dev@comedor.local',
      role: 'CHEF',
      establishment: { id: 'est-1', name: 'Comedor Central', open: true },
    };
    const promotedProfile: StaffProfile = {
      ...chefProfile,
      role: 'COUNTER_MANAGER',
    };

    localStorage.setItem('auth_token', 'staff-jwt');
    localStorage.setItem('auth_profile', JSON.stringify(chefProfile));

    global.fetch = vi.fn().mockImplementation((url: string) => {
      if (url === '/api/v1/kitchen/context') {
        return Promise.resolve({
          ok: false,
          status: 403,
          json: async () => ({ code: 'FORBIDDEN', message: 'No tienes permisos para acceder a este recurso.' }),
        });
      }
      if (url === '/api/v1/staff/me') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => promotedProfile,
        });
      }
      return Promise.reject(new Error(`Unexpected URL ${url}`));
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await expect(apiClient.get('/kitchen/context')).rejects.toMatchObject({ status: 403 });

    await waitFor(() => {
      expect((result.current.sessionUser as StaffProfile).role).toBe('COUNTER_MANAGER');
    });
    expect(JSON.parse(localStorage.getItem('auth_profile') || '{}').role).toBe('COUNTER_MANAGER');
  });

  it('revalidates staff role on window focus while respecting throttling', async () => {
    const chefProfile: StaffProfile = {
      id: 'staff-2',
      email: 'chef.dev@comedor.local',
      role: 'CHEF',
      establishment: { id: 'est-1', name: 'Comedor Central', open: true },
    };
    const updatedProfile: StaffProfile = {
      ...chefProfile,
      role: 'ADMIN',
    };

    localStorage.setItem('auth_token', 'staff-jwt');
    localStorage.setItem('auth_profile', JSON.stringify(chefProfile));

    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => updatedProfile,
    });
    global.fetch = fetchSpy;

    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      window.dispatchEvent(new Event('focus'));
      window.dispatchEvent(new Event('focus'));
    });

    await waitFor(() => {
      expect((result.current.sessionUser as StaffProfile).role).toBe('ADMIN');
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('refreshes DINER active establishment open status via refreshDinerProfile and throttled window focus', async () => {
    const initialDiner: DinerProfile = {
      id: 'diner-1',
      email: 'diner@mail.com',
      role: 'DINER',
      activeEstablishment: { id: 'est-1', name: 'Comedor Central', open: true },
      staleEstablishmentCleared: false,
    };
    const refreshedDiner: DinerProfile = {
      ...initialDiner,
      activeEstablishment: { id: 'est-1', name: 'Comedor Central', open: false },
    };

    localStorage.setItem('auth_token', 'diner-jwt');
    localStorage.setItem('auth_profile', JSON.stringify(initialDiner));

    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => refreshedDiner,
    });
    global.fetch = fetchSpy;

    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      window.dispatchEvent(new Event('focus'));
      window.dispatchEvent(new Event('focus'));
    });

    await waitFor(() => {
      expect(result.current.activeEstablishment?.open).toBe(false);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith('/api/v1/diner/me', expect.anything());
    expect(JSON.parse(localStorage.getItem('auth_profile') || '{}').activeEstablishment.open).toBe(false);
  });

  it('clears activeEstablishment and sets staleNotice when refreshDinerProfile reports staleEstablishmentCleared', async () => {
    const initialDiner: DinerProfile = {
      id: 'diner-1',
      email: 'diner@mail.com',
      role: 'DINER',
      activeEstablishment: { id: 'est-1', name: 'Comedor Central', open: true },
      staleEstablishmentCleared: false,
    };
    const staleDiner: DinerProfile = {
      ...initialDiner,
      activeEstablishment: null,
      staleEstablishmentCleared: true,
    };

    localStorage.setItem('auth_token', 'diner-jwt');
    localStorage.setItem('auth_profile', JSON.stringify(initialDiner));

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => staleDiner,
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.refreshDinerProfile();
    });

    expect(result.current.activeEstablishment).toBeNull();
    expect(result.current.staleNotice).toBe('El establecimiento seleccionado ya no está disponible.');
  });
});
