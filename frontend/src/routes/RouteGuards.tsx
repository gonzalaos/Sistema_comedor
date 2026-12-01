import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export const PublicOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, activeEstablishment } = useAuth();

  if (isAuthenticated) {
    return <Navigate to={activeEstablishment ? '/' : '/establishments'} replace />;
  }

  return <>{children}</>;
};

export const RequireDinerAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, diner, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[#FAF9F6]">
        <div className="w-8 h-8 rounded-full border-2 border-[#B45309] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || (diner && diner.role !== 'DINER')) {
    return <Navigate to="/login" replace />;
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
