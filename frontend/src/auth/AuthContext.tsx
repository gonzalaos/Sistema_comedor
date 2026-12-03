import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { AuthUserProfile, DinerProfile, EstablishmentSummary, StaffProfile, StaffRole } from '../api/types';
import { apiClient, setForbiddenHandler, setUnauthorizedHandler } from '../api/apiClient';

export function isDinerProfile(user: AuthUserProfile | null): user is DinerProfile {
  return user !== null && user.role === 'DINER';
}

export function getHomeRouteForUser(user: AuthUserProfile | null): string {
  if (!user) {
    return '/login';
  }
  switch (user.role) {
    case 'ADMIN':
      return '/admin';
    case 'CHEF':
      return '/kitchen';
    case 'COUNTER_MANAGER':
      return '/counter';
    case 'DINER':
      return (user as DinerProfile).activeEstablishment ? '/' : '/establishments';
    default:
      return '/login';
  }
}

interface AuthContextType {
  sessionUser: AuthUserProfile | null;
  diner: DinerProfile | null;
  activeEstablishment: EstablishmentSummary | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  staleNotice: string | null;
  expiredNotice: string | null;
  login: (token: string, profile: AuthUserProfile) => void;
  logout: () => void;
  clearStaleNotice: () => void;
  clearExpiredNotice: () => void;
  setActiveEstablishment: (establishment: EstablishmentSummary | null) => void;
  updateSessionRole: (role: StaffRole) => void;
  refreshStaffProfile: () => Promise<StaffProfile | null>;
  refreshDinerProfile: () => Promise<DinerProfile | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{
  initialProfile?: AuthUserProfile | null;
  initialToken?: string | null;
  children: React.ReactNode;
}> = ({ initialProfile = null, initialToken = null, children }) => {
  const [token, setToken] = useState<string | null>(() => initialToken ?? localStorage.getItem('auth_token'));
  const [sessionUser, setSessionUser] = useState<AuthUserProfile | null>(() => {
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
  const [activeEstablishment, setActiveEstablishmentState] = useState<EstablishmentSummary | null>(() => {
    if (!sessionUser) return null;
    return isDinerProfile(sessionUser) ? sessionUser.activeEstablishment : sessionUser.establishment;
  });
  const [isLoading] = useState<boolean>(false);
  const [staleNotice, setStaleNotice] = useState<string | null>(() =>
    isDinerProfile(sessionUser) && sessionUser.staleEstablishmentCleared
      ? 'El establecimiento seleccionado ya no está disponible.'
      : null
  );
  const [expiredNotice, setExpiredNotice] = useState<string | null>(null);
  const lastFocusSyncRef = useRef<number>(0);
  const syncInFlightRef = useRef<Promise<StaffProfile | null> | null>(null);
  const dinerSyncInFlightRef = useRef<Promise<DinerProfile | null> | null>(null);

  const logout = useCallback(() => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_profile');
    setToken(null);
    setSessionUser(null);
    setActiveEstablishmentState(null);
  }, []);

  const login = useCallback((newToken: string, profile: AuthUserProfile) => {
    localStorage.setItem('auth_token', newToken);
    localStorage.setItem('auth_profile', JSON.stringify(profile));
    setToken(newToken);
    setSessionUser(profile);
    if (isDinerProfile(profile)) {
      setActiveEstablishmentState(profile.activeEstablishment);
      if (profile.staleEstablishmentCleared) {
        setStaleNotice('El establecimiento seleccionado ya no está disponible.');
      }
    } else {
      setActiveEstablishmentState(profile.establishment);
      setStaleNotice(null);
    }
  }, []);

  const updateSessionRole = useCallback((role: StaffRole) => {
    setSessionUser((prev) => {
      if (!prev || isDinerProfile(prev)) return prev;
      const updated: StaffProfile = { ...prev, role };
      localStorage.setItem('auth_profile', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const refreshStaffProfile = useCallback(async (): Promise<StaffProfile | null> => {
    if (!token || !sessionUser || isDinerProfile(sessionUser)) {
      return null;
    }
    if (syncInFlightRef.current) {
      return syncInFlightRef.current;
    }
    const request = Promise.resolve(apiClient.get<StaffProfile>('/staff/me'))
      .then((freshProfile) => {
        if (!freshProfile || !freshProfile.role || !freshProfile.establishment) return null;
        localStorage.setItem('auth_profile', JSON.stringify(freshProfile));
        setSessionUser(freshProfile);
        setActiveEstablishmentState(freshProfile.establishment);
        return freshProfile;
      })
      .catch(() => null)
      .finally(() => {
        syncInFlightRef.current = null;
      });
    syncInFlightRef.current = request;
    return request;
  }, [token, sessionUser]);

  const refreshDinerProfile = useCallback(async (): Promise<DinerProfile | null> => {
    if (!token || !sessionUser || !isDinerProfile(sessionUser)) {
      return null;
    }
    if (dinerSyncInFlightRef.current) {
      return dinerSyncInFlightRef.current;
    }
    const request = Promise.resolve(apiClient.get<DinerProfile>('/diner/me'))
      .then((freshProfile) => {
        if (!freshProfile || freshProfile.role !== 'DINER') return null;
        localStorage.setItem('auth_profile', JSON.stringify(freshProfile));
        setSessionUser(freshProfile);
        setActiveEstablishmentState(freshProfile.activeEstablishment);
        if (freshProfile.staleEstablishmentCleared) {
          setStaleNotice('El establecimiento seleccionado ya no está disponible.');
        }
        return freshProfile;
      })
      .catch(() => null)
      .finally(() => {
        dinerSyncInFlightRef.current = null;
      });
    dinerSyncInFlightRef.current = request;
    return request;
  }, [token, sessionUser]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      setExpiredNotice('Tu sesión expiró. Inicia sesión nuevamente.');
    });

    setForbiddenHandler(() => {
      void refreshStaffProfile();
    });

    return () => {
      setUnauthorizedHandler(null);
      setForbiddenHandler(null);
    };
  }, [logout, refreshStaffProfile]);

  useEffect(() => {
    if (!token || !sessionUser) {
      return;
    }

    const handleFocus = () => {
      const now = Date.now();
      if (now - lastFocusSyncRef.current < 3000) {
        return;
      }
      lastFocusSyncRef.current = now;
      if (isDinerProfile(sessionUser)) {
        void refreshDinerProfile();
      } else {
        void refreshStaffProfile();
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [token, sessionUser, refreshStaffProfile, refreshDinerProfile]);

  const clearStaleNotice = useCallback(() => {
    setStaleNotice(null);
    setSessionUser((prev) => {
      if (!prev || !isDinerProfile(prev)) return prev;
      const updated: DinerProfile = { ...prev, staleEstablishmentCleared: false };
      localStorage.setItem('auth_profile', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const clearExpiredNotice = useCallback(() => {
    setExpiredNotice(null);
  }, []);

  const setActiveEstablishment = useCallback((establishment: EstablishmentSummary | null) => {
    setActiveEstablishmentState(establishment);
    setSessionUser((prev) => {
      if (!prev) return prev;
      if (isDinerProfile(prev)) {
        const updated: DinerProfile = { ...prev, activeEstablishment: establishment };
        localStorage.setItem('auth_profile', JSON.stringify(updated));
        return updated;
      }
      if (establishment) {
        const updated: StaffProfile = { ...prev, establishment };
        localStorage.setItem('auth_profile', JSON.stringify(updated));
        return updated;
      }
      return prev;
    });
  }, []);

  const diner = isDinerProfile(sessionUser) ? sessionUser : null;

  const value: AuthContextType = {
    sessionUser,
    diner,
    activeEstablishment,
    token,
    isAuthenticated: Boolean(token && sessionUser),
    isLoading,
    staleNotice,
    expiredNotice,
    login,
    logout,
    clearStaleNotice,
    clearExpiredNotice,
    setActiveEstablishment,
    updateSessionRole,
    refreshStaffProfile,
    refreshDinerProfile,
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
