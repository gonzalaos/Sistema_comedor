import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { AuthProvider, useAuth } from './AuthContext';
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
});
