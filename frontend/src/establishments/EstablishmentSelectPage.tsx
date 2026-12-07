import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowLeft,
  CaretDown,
  CaretUp,
  Clock,
  Storefront,
  ArrowClockwise,
  SignOut,
} from '@phosphor-icons/react';
import { apiClient, ApiError } from '../api/apiClient';
import { DailyOperatingHours, DayOfWeek, EstablishmentSummary } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { normalizeForSearch } from './normalizeText';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { AlertBanner } from '../components/ui/AlertBanner';
import { TopBar } from '../components/ui/TopBar';
import { SearchInput } from '../components/ui/SearchInput';

const DAY_LABELS: Record<DayOfWeek, string> = {
  MONDAY: 'Lunes',
  TUESDAY: 'Martes',
  WEDNESDAY: 'Miércoles',
  THURSDAY: 'Jueves',
  FRIDAY: 'Viernes',
  SATURDAY: 'Sábado',
  SUNDAY: 'Domingo',
};

function formatDaySchedule(day: DailyOperatingHours): string {
  if (!day.open) {
    return 'Cerrado';
  }
  if (day.openTime?.startsWith('00:00') && day.closeTime?.startsWith('23:59')) {
    return 'Abierto 24 hs';
  }
  if (day.openTime && day.closeTime) {
    return `${day.openTime.slice(0, 5)}–${day.closeTime.slice(0, 5)}`;
  }
  return 'Abierto';
}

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
  const rowButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastFocusRefetchRef = useRef<number>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [expandedVenueIds, setExpandedVenueIds] = useState<Record<string, boolean>>({});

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
    staleTime: 0,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }
    const handleFocus = () => {
      const now = Date.now();
      if (now - lastFocusRefetchRef.current < 3000) {
        return;
      }
      lastFocusRefetchRef.current = now;
      void refetch();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [isAuthenticated, refetch]);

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

  const allClosed = establishments.length > 0 && establishments.every((e) => !e.open);

  const handleClearSearch = () => {
    setSearchQuery('');
    searchInputRef.current?.focus();
  };

  const handleSelectRow = (establishmentId: string) => {
    if (isBusy) return;
    selectMutation.mutate(establishmentId);
  };

  const toggleExpandedSchedule = (establishmentId: string) => {
    setExpandedVenueIds((prev) => ({
      ...prev,
      [establishmentId]: !prev[establishmentId],
    }));
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && filteredEstablishments.length === 1 && !isBusy) {
      e.preventDefault();
      handleSelectRow(filteredEstablishments[0].id);
    } else if (e.key === 'ArrowDown' && filteredEstablishments.length > 0) {
      e.preventDefault();
      rowButtonRefs.current[0]?.focus();
    }
  };

  const handleRowKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = rowButtonRefs.current[index + 1];
      if (next) next.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (index === 0) {
        searchInputRef.current?.focus();
      } else {
        rowButtonRefs.current[index - 1]?.focus();
      }
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <TopBar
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

        {!isLoading && !isError && allClosed && (
          <AlertBanner
            variant="warning"
            role="status"
            message="Todos los comedores están cerrados en este momento. Puedes seleccionar uno igualmente para consultar su información."
          />
        )}

        <SearchInput
          ref={searchInputRef}
          aria-label="Buscar comedor por nombre"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onClear={handleClearSearch}
          onKeyDown={handleSearchKeyDown}
          shortcutHint="/"
          placeholder="Buscar por nombre (ej. Central, Ingeniería...)"
        />

        {isLoading ? (
          <SurfaceCard className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#475569]">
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
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#475569]">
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
                {filteredEstablishments.map((est, index) => {
                  const isCurrent = activeEstablishment?.id === est.id;
                  const isSelectingThis =
                    selectMutation.isPending && selectMutation.variables === est.id;
                  const statusLabel = est.open ? 'Abierto' : 'Cerrado';

                  return (
                    <tr
                      key={est.id}
                      onClick={() => handleSelectRow(est.id)}
                      className={`group border-b border-[#E2E8F0] last:border-b-0 transition-colors hover:bg-[#EFF6FF]/60 active:bg-[#DBEAFE] has-[:focus-visible]:bg-[#EFF6FF]/80 has-[:focus-visible]:shadow-[inset_3px_0_0_0_#2563EB] ${
                        isBusy ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      <td className="py-3 px-5">
                        <button
                          ref={(el) => {
                            rowButtonRefs.current[index] = el;
                          }}
                          type="button"
                          disabled={isBusy}
                          onMouseDown={(e) => e.preventDefault()}
                          onKeyDown={(e) => handleRowKeyDown(e, index)}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectRow(est.id);
                          }}
                          aria-label={`Seleccionar ${est.name}, ${statusLabel}${isCurrent ? ', Actual' : ''}`}
                          className="w-full text-left focus:outline-none focus-visible:outline-none rounded-lg cursor-pointer disabled:cursor-not-allowed"
                        >
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="text-base font-semibold text-[#0F172A] group-hover:text-[#2563EB] group-has-[:focus-visible]:text-[#2563EB] transition-colors">
                              {est.name}
                            </span>
                            {isCurrent && (
                              <StatusBadge variant="accent">Actual</StatusBadge>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-[#475569]">
                            {isSelectingThis
                              ? 'Seleccionando...'
                              : est.open
                              ? 'Abierto para pedidos ahora'
                              : 'Fuera de horario (solo consulta)'}
                          </p>
                        </button>
                        {(est.todayHours || (est.operatingHours && est.operatingHours.length > 0)) && (
                          <div className="mt-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-3">
                              {est.todayHours && (
                                <span className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
                                  <Clock size={14} aria-hidden="true" className="text-[#64748B] shrink-0" />
                                  <span className="font-mono tabular-nums">
                                    {`Hoy: ${formatDaySchedule(est.todayHours)}`}
                                  </span>
                                </span>
                              )}
                              {est.operatingHours && est.operatingHours.length > 0 && (
                                <button
                                  type="button"
                                  aria-expanded={Boolean(expandedVenueIds[est.id])}
                                  aria-controls={`venue-hours-${est.id}`}
                                  aria-label={`${
                                    expandedVenueIds[est.id] ? 'Ocultar' : 'Ver'
                                  } horarios de ${est.name}`}
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleExpandedSchedule(est.id);
                                  }}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 rounded-md px-2 py-1 cursor-pointer"
                                >
                                  <span>
                                    {expandedVenueIds[est.id] ? 'Ocultar horarios' : 'Ver horarios'}
                                  </span>
                                  {expandedVenueIds[est.id] ? (
                                    <CaretUp size={13} weight="bold" aria-hidden="true" />
                                  ) : (
                                    <CaretDown size={13} weight="bold" aria-hidden="true" />
                                  )}
                                </button>
                              )}
                            </div>

                            {expandedVenueIds[est.id] &&
                              est.operatingHours &&
                              est.operatingHours.length > 0 && (
                                <div
                                  id={`venue-hours-${est.id}`}
                                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs"
                                >
                                  {est.operatingHours.map((day) => (
                                    <div
                                      key={day.dayOfWeek}
                                      className={`flex items-center justify-between gap-3 py-0.5 ${
                                        est.todayHours?.dayOfWeek === day.dayOfWeek
                                          ? 'font-semibold text-[#0F172A]'
                                          : 'text-[#475569]'
                                      }`}
                                    >
                                      <span>{DAY_LABELS[day.dayOfWeek]}</span>
                                      <span className="font-mono tabular-nums">
                                        {formatDaySchedule(day)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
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
                            className="w-4 shrink-0 text-[#64748B] group-hover:text-[#2563EB] group-hover:translate-x-0.5 group-has-[:focus-visible]:text-[#2563EB] group-has-[:focus-visible]:translate-x-0.5 transition-[transform,color]"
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
