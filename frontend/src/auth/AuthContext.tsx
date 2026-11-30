import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { DinerProfile, EstablishmentSummary } from '../api/types';
import { setUnauthorizedHandler } from '../api/apiClient';

interface AuthContextType {
  diner: DinerProfile | null;
  activeEstablishment: EstablishmentSummary | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  staleNotice: string | null;
  expiredNotice: string | null;
  login: (token: string, profile: DinerProfile) => void;
  logout: () => void;
  clearStaleNotice: () => void;
  clearExpiredNotice: () => void;
  setActiveEstablishment: (establishment: EstablishmentSummary | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{
  initialProfile?: DinerProfile | null;
  children: React.ReactNode;
}> = ({ initialProfile = null, children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('auth_token'));
  const [diner, setDiner] = useState<DinerProfile | null>(() => {
    if (initialProfile) return initialProfile;
    const stored = localStorage.getItem('auth_profile');
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch {
        return null;
      }
    }
    return null;
  });
  const [activeEstablishment, setActiveEstablishmentState] = useState<EstablishmentSummary | null>(
    () => diner?.activeEstablishment || null
  );
  const [isLoading] = useState<boolean>(false);
  const [staleNotice, setStaleNotice] = useState<string | null>(
    () => (diner?.staleEstablishmentCleared ? 'El establecimiento seleccionado ya no está disponible.' : null)
  );
  const [expiredNotice, setExpiredNotice] = useState<string | null>(null);

  const logout = useCallback(() => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_profile');
    setToken(null);
    setDiner(null);
    setActiveEstablishmentState(null);
  }, []);

  const login = useCallback((newToken: string, profile: DinerProfile) => {
    localStorage.setItem('auth_token', newToken);
    localStorage.setItem('auth_profile', JSON.stringify(profile));
    setToken(newToken);
    setDiner(profile);
    setActiveEstablishmentState(profile.activeEstablishment);
    if (profile.staleEstablishmentCleared) {
      setStaleNotice('El establecimiento seleccionado ya no está disponible.');
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      setExpiredNotice('Tu sesión expiró. Inicia sesión nuevamente.');
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [logout]);

  const clearStaleNotice = useCallback(() => {
    setStaleNotice(null);
    setDiner((prev) => {
      if (!prev) return null;
      const updated = { ...prev, staleEstablishmentCleared: false };
      localStorage.setItem('auth_profile', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const clearExpiredNotice = useCallback(() => {
    setExpiredNotice(null);
  }, []);

  const setActiveEstablishment = useCallback((establishment: EstablishmentSummary | null) => {
    setActiveEstablishmentState(establishment);
    setDiner((prev) => {
      if (!prev) return null;
      const updated = { ...prev, activeEstablishment: establishment };
      localStorage.setItem('auth_profile', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const value: AuthContextType = {
    diner,
    activeEstablishment,
    token,
    isAuthenticated: Boolean(token && diner),
    isLoading,
    staleNotice,
    expiredNotice,
    login,
    logout,
    clearStaleNotice,
    clearExpiredNotice,
    setActiveEstablishment,
  };

  return React.createElement(AuthContext.Provider, { value }, children);
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
