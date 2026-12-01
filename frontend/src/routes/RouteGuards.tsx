import React from 'react';
import { Navigate } from 'react-router-dom';
import { getHomeRouteForUser, useAuth } from '../auth/AuthContext';
import { StaffRole } from '../api/types';

export const PublicOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, sessionUser } = useAuth();

  if (isAuthenticated && sessionUser) {
    return <Navigate to={getHomeRouteForUser(sessionUser)} replace />;
  }

  return <>{children}</>;
};

export const RequireDinerAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, sessionUser, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[#FAF9F6]">
        <div className="w-8 h-8 rounded-full border-2 border-[#B45309] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || !sessionUser) {
    return <Navigate to="/login" replace />;
  }

  if (sessionUser.role !== 'DINER') {
    return <Navigate to={getHomeRouteForUser(sessionUser)} replace />;
  }

  return <>{children}</>;
};

export const RequireEstablishment: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeEstablishment } = useAuth();

  if (!activeEstablishment) {
    return <Navigate to="/establishments" replace />;
  }

  return <>{children}</>;
};

export const RequireStaffRole: React.FC<{
  allowedRole: StaffRole;
  children: React.ReactNode;
}> = ({ allowedRole, children }) => {
  const { isAuthenticated, sessionUser, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[#FAF9F6]">
        <div className="w-8 h-8 rounded-full border-2 border-[#B45309] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || !sessionUser) {
    return <Navigate to="/staff/login" replace />;
  }

  if (sessionUser.role !== allowedRole) {
    return <Navigate to={getHomeRouteForUser(sessionUser)} replace />;
  }

  return <>{children}</>;
};
