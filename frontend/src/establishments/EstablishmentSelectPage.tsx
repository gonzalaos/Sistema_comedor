import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MagnifyingGlass,
  XCircle,
  ArrowRight,
  ArrowLeft,
  Storefront,
  ArrowClockwise,
  SignOut,
} from '@phosphor-icons/react';
import { apiClient, ApiError } from '../api/apiClient';
import { EstablishmentSummary } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { normalizeForSearch } from './normalizeText';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { AlertBanner } from '../components/ui/AlertBanner';
import { TopBar } from '../components/ui/TopBar';

export const EstablishmentSelectPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const {
    isAuthenticated,
    activeEstablishment,
    setActiveEstablishment,
    logout,
    staleNotice,
    clearStaleNotice,
  } = useAuth();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const {
    data: establishments = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<EstablishmentSummary[]>({
    queryKey: ['establishments'],
    queryFn: () => apiClient.get<EstablishmentSummary[]>('/establishments'),
    enabled: isAuthenticated,
  });

  const selectMutation = useMutation({
    mutationFn: (establishmentId: string) =>
      apiClient.put<EstablishmentSummary>('/diner/active-establishment', { establishmentId }),
    onMutate: () => {
      setErrorMessage(null);
    },
    onSuccess: (updatedVenue) => {
      clearStaleNotice();
      setActiveEstablishment(updatedVenue);
      navigate('/');
    },
    onError: (err: unknown) => {
      const apiErr = err as ApiError;
      if (apiErr?.code === 'ESTABLISHMENT_UNAVAILABLE') {
        setErrorMessage('El establecimiento seleccionado ya no está disponible.');
        queryClient.invalidateQueries({ queryKey: ['establishments'] });
      } else {
        setErrorMessage('No pudimos completar la solicitud. Intenta nuevamente.');
      }
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () => apiClient.delete('/diner/active-establishment'),
    onMutate: () => {
      setErrorMessage(null);
    },
    onSuccess: () => {
      logout();
      queryClient.clear();
      navigate('/login');
    },
    onError: (err: unknown) => {
      const apiErr = err as ApiError;
      if (apiErr?.status === 401) {
        queryClient.clear();
        navigate('/login');
        return;
      }
      setErrorMessage('No pudimos completar la solicitud. Intenta nuevamente.');
    },
  });

  const isBusy = selectMutation.isPending || logoutMutation.isPending;

  const filteredEstablishments = useMemo(() => {
    if (!searchQuery.trim()) return establishments;
    const normalizedQuery = normalizeForSearch(searchQuery);
    return establishments.filter((e) =>
      normalizeForSearch(e.name).includes(normalizedQuery)
    );
  }, [establishments, searchQuery]);

  const handleClearSearch = () => {
    setSearchQuery('');
    searchInputRef.current?.focus();
  };

  const handleSelectRow = (establishmentId: string) => {
    if (isBusy) return;
    selectMutation.mutate(establishmentId);
  };

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <TopBar
        leftExtra={
          activeEstablishment && (
            <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/10 text-xs text-[#E2E8F0]">
              Cambiando de comedor
            </span>
          )
        }
        rightContent={
          <>
            {activeEstablishment && (
              <SecondaryButton
                type="button"
                variant="ghost-dark"
                disabled={isBusy}
                onClick={() => navigate('/')}
                className="text-xs font-semibold"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span className="hidden sm:inline">Volver al comedor</span>
              </SecondaryButton>
            )}
            <SecondaryButton
              type="button"
              variant="ghost-dark"
              disabled={isBusy}
              onClick={() => logoutMutation.mutate()}
              className="text-xs font-semibold"
            >
              <SignOut size={16} aria-hidden="true" />
              <span>{logoutMutation.isPending ? 'Cerrando sesión...' : 'Cerrar sesión'}</span>
            </SecondaryButton>
          </>
        }
      />

      <main className="flex-1 w-full max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              Selecciona tu establecimiento
            </h1>
            <p className="mt-1.5 text-sm text-[#475569]">
              Elige tu comedor para ver el menú disponible. Puedes cambiar de lugar en cualquier momento.
            </p>
          </div>
          {!isLoading && !isError && establishments.length > 0 && (
            <span aria-live="polite" className="text-xs font-medium text-[#475569] tabular-nums shrink-0">
              {filteredEstablishments.length} {filteredEstablishments.length === 1 ? 'comedor' : 'comedores'}
            </span>
          )}
        </div>

        {staleNotice && (
          <AlertBanner variant="warning" message={staleNotice} onDismiss={clearStaleNotice} />
        )}

        {errorMessage && <AlertBanner variant="error" message={errorMessage} />}

        <div className="relative">
          <MagnifyingGlass
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="text"
            aria-label="Buscar comedor por nombre"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && searchQuery) {
                e.preventDefault();
                handleClearSearch();
              }
            }}
            placeholder="Buscar por nombre (ej. Central, Ingeniería...)"
            className="w-full pl-10 pr-12 py-3 rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] placeholder-[#64748B] text-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] focus:border-[#2563EB] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="Limpiar búsqueda"
              className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#64748B] hover:text-[#0F172A] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
            >
              <XCircle size={18} weight="fill" aria-hidden="true" />
            </button>
          )}
        </div>

        {isLoading ? (
          <SurfaceCard className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                  <th
                    scope="col"
                    className="py-3.5 px-5 text-xs font-semibold text-[#475569]"
                  >
                    Establecimiento
                  </th>
                  <th
                    scope="col"
                    className="py-3.5 px-5 text-right text-xs font-semibold text-[#475569]"
                  >
                    <div className="inline-flex items-center justify-end gap-3">
                      <span className="inline-block min-w-[5.25rem] text-center">Estado</span>
                      <span className="w-4 shrink-0" aria-hidden="true" />
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {[1, 2, 3, 4].map((row) => (
                  <tr key={row} data-testid="table-skeleton-row">
                    <td className="py-4 px-5">
                      <div className="space-y-2">
                        <div className="h-4 w-44 rounded bg-[#E2E8F0] animate-pulse motion-reduce:animate-none" />
                        <div className="h-3 w-32 rounded bg-[#F1F5F9] animate-pulse motion-reduce:animate-none" />
                      </div>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <div className="inline-flex items-center justify-end gap-3">
                        <div className="h-6 w-[5.25rem] rounded-full bg-[#E2E8F0] animate-pulse motion-reduce:animate-none" />
                        <span className="w-4 shrink-0" aria-hidden="true" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </SurfaceCard>
        ) : isError ? (
          <SurfaceCard className="p-8 text-center space-y-4">
            <p className="text-[#334155] text-sm">
              No pudimos cargar los establecimientos disponibles en este momento.
            </p>
            <div className="flex justify-center">
              <PrimaryButton
                type="button"
                onClick={() => refetch()}
                className="w-auto px-4 py-2.5 gap-2"
              >
                <ArrowClockwise size={16} aria-hidden="true" />
                <span>Reintentar</span>
              </PrimaryButton>
            </div>
          </SurfaceCard>
        ) : establishments.length === 0 ? (
          <SurfaceCard className="p-10 text-center space-y-2">
            <Storefront size={36} className="mx-auto text-[#64748B]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[#0F172A]">No hay establecimientos activos</h2>
            <p className="text-[#475569] text-sm">
              Actualmente no hay comedores habilitados en la plataforma. Intenta más tarde.
            </p>
          </SurfaceCard>
        ) : filteredEstablishments.length === 0 ? (
          <SurfaceCard className="p-10 text-center space-y-4">
            <p className="text-[#475569] text-sm">
              No encontramos ningún establecimiento que coincida con &quot;{searchQuery}&quot;.
            </p>
            <SecondaryButton type="button" onClick={handleClearSearch}>
              <span>Limpiar búsqueda</span>
            </SecondaryButton>
          </SurfaceCard>
        ) : (
          <SurfaceCard className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                  <th
                    scope="col"
                    className="py-3.5 px-5 text-xs font-semibold text-[#475569]"
                  >
                    Establecimiento
                  </th>
                  <th
                    scope="col"
                    className="py-3.5 px-5 text-right text-xs font-semibold text-[#475569]"
                  >
                    <div className="inline-flex items-center justify-end gap-3">
                      <span className="inline-block min-w-[5.25rem] text-center">Estado</span>
                      <span className="w-4 shrink-0" aria-hidden="true" />
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredEstablishments.map((est) => {
                  const isCurrent = activeEstablishment?.id === est.id;
                  const isSelectingThis =
                    selectMutation.isPending && selectMutation.variables === est.id;
                  const statusLabel = est.open ? 'Abierto' : 'Cerrado';

                  return (
                    <tr
                      key={est.id}
                      onClick={() => handleSelectRow(est.id)}
                      className={`group border-b border-[#E2E8F0] last:border-b-0 transition-colors hover:bg-[#EFF6FF]/60 active:bg-[#DBEAFE] focus-within:bg-[#EFF6FF]/60 focus-within:ring-2 focus-within:ring-inset focus-within:ring-[#2563EB] ${
                        isBusy ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      <td className="py-4 px-5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectRow(est.id);
                          }}
                          aria-label={`Seleccionar ${est.name}, ${statusLabel}${isCurrent ? ', Actual' : ''}`}
                          className="w-full text-left focus:outline-none rounded-lg cursor-pointer disabled:cursor-not-allowed"
                        >
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="text-base font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                              {est.name}
                            </span>
                            {isCurrent && (
                              <StatusBadge variant="accent">Actual</StatusBadge>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-[#475569]">
                            {isSelectingThis
                              ? 'Seleccionando...'
                              : est.open
                              ? 'Abierto para pedidos ahora'
                              : 'Fuera de horario de atención'}
                          </p>
                        </button>
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-3">
                          <StatusBadge
                            variant={est.open ? 'success' : 'neutral'}
                            dot
                            className="justify-center min-w-[5.25rem] py-1 text-xs"
                          >
                            {statusLabel}
                          </StatusBadge>
                          <ArrowRight
                            size={16}
                            weight="bold"
                            aria-hidden="true"
                            className="w-4 shrink-0 text-[#94A3B8] group-hover:text-[#2563EB] group-hover:translate-x-0.5 transition-[transform,color]"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </SurfaceCard>
        )}
      </main>
    </div>
  );
};
