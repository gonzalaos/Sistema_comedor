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

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('auth_token'));
  const [diner, setDiner] = useState<DinerProfile | null>(null);
  const [activeEstablishment, setActiveEstablishmentState] = useState<EstablishmentSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [staleNotice, setStaleNotice] = useState<string | null>(null);
  const [expiredNotice, setExpiredNotice] = useState<string | null>(null);

  const logout = useCallback(() => {
    localStorage.removeItem('auth_token');
    setToken(null);
    setDiner(null);
    setActiveEstablishmentState(null);
  }, []);

  const login = useCallback((newToken: string, profile: DinerProfile) => {
    localStorage.setItem('auth_token', newToken);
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
  }, []);

  const clearExpiredNotice = useCallback(() => {
    setExpiredNotice(null);
  }, []);

  const setActiveEstablishment = useCallback((establishment: EstablishmentSummary | null) => {
    setActiveEstablishmentState(establishment);
    setDiner((prev) => (prev ? { ...prev, activeEstablishment: establishment } : null));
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
