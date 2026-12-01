import React, { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MagnifyingGlass,
  XCircle,
  ArrowRight,
  WarningCircle,
  Storefront,
  ArrowClockwise,
  SignOut,
} from '@phosphor-icons/react';
import { apiClient, ApiError } from '../api/apiClient';
import { EstablishmentSummary } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { normalizeForSearch } from './normalizeText';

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
    <div className="min-h-[100dvh] bg-[#FAF9F6] text-[#18181B] py-10 px-4 sm:px-6 lg:px-8 selection:bg-[#B45309]/20 selection:text-[#B45309]">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-600/20 text-xs uppercase tracking-widest text-[#B45309] font-semibold mb-3">
              <Storefront size={16} weight="bold" />
              <span>Selección de Comedor</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900">
              Selecciona tu establecimiento
            </h1>
            <p className="mt-2 text-stone-600 text-sm sm:text-base font-sans">
              Elige el comedor donde realizarás tus consumos. Puedes cambiar de establecimiento en cualquier momento.
            </p>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => logoutMutation.mutate()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-stone-100 border border-stone-200/80 text-stone-700 text-xs font-semibold shadow-sm transition active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer self-start shrink-0"
          >
            <SignOut size={15} weight="bold" />
            <span>{logoutMutation.isPending ? 'Cerrando sesión...' : 'Cerrar sesión'}</span>
          </button>
        </div>

        {staleNotice && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-900 text-sm shadow-sm"
          >
            <div className="flex items-start gap-3">
              <WarningCircle size={20} className="shrink-0 text-[#B45309] mt-0.5" weight="fill" />
              <span>{staleNotice}</span>
            </div>
            <button
              type="button"
              onClick={clearStaleNotice}
              aria-label="Cerrar aviso"
              className="text-amber-800 hover:text-amber-950 p-1 rounded-lg transition cursor-pointer"
            >
              <XCircle size={18} weight="fill" />
            </button>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-3 p-4 rounded-2xl bg-red-50 border border-red-200/80 text-red-900 text-sm shadow-sm"
          >
            <WarningCircle size={20} className="shrink-0 text-red-600 mt-0.5" weight="fill" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="relative">
          <MagnifyingGlass
            size={20}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400"
          />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nombre (ej. Central, Unión...)"
            className="w-full pl-12 pr-10 py-3.5 rounded-2xl border border-stone-200/80 bg-white text-stone-900 placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#B45309] shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="Limpiar búsqueda"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-1 rounded-lg cursor-pointer"
            >
              <XCircle size={18} weight="fill" />
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="overflow-hidden rounded-[2rem] bg-white border border-stone-200/80 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-stone-200/80 bg-[#FAF9F6]/60">
                  <th
                    scope="col"
                    className="py-4 px-6 text-xs font-semibold uppercase tracking-wider text-stone-500"
                  >
                    Establecimiento
                  </th>
                  <th
                    scope="col"
                    className="py-4 px-6 text-right text-xs font-semibold uppercase tracking-wider text-stone-500"
                  >
                    <div className="inline-flex items-center justify-end gap-3">
                      <span className="inline-block min-w-[5.25rem] text-center">Estado</span>
                      <span className="w-4 shrink-0" aria-hidden="true" />
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {[1, 2, 3, 4].map((row) => (
                  <tr key={row} data-testid="table-skeleton-row">
                    <td className="py-5 px-6">
                      <div className="space-y-2">
                        <div className="h-4 w-44 rounded-lg bg-stone-200/70 animate-pulse" />
                        <div className="h-3 w-32 rounded-lg bg-stone-100 animate-pulse" />
                      </div>
                    </td>
                    <td className="py-5 px-6 text-right">
                      <div className="inline-flex items-center justify-end gap-3">
                        <div className="h-6 w-[5.25rem] rounded-full bg-stone-200/70 animate-pulse" />
                        <span className="w-4 shrink-0" aria-hidden="true" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : isError ? (
          <div className="p-8 text-center rounded-[2rem] bg-white border border-stone-200/80 shadow-sm space-y-4">
            <p className="text-stone-700 text-sm">
              No pudimos cargar los establecimientos disponibles en este momento.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-medium transition cursor-pointer active:scale-[0.98]"
            >
              <ArrowClockwise size={16} />
              <span>Reintentar</span>
            </button>
          </div>
        ) : establishments.length === 0 ? (
          <div className="p-12 text-center rounded-[2rem] bg-white border border-stone-200/80 shadow-sm space-y-2">
            <Storefront size={40} className="mx-auto text-stone-400" />
            <h3 className="text-lg font-medium text-stone-800">No hay establecimientos activos</h3>
            <p className="text-stone-500 text-sm">
              Actualmente no hay comedores habilitados en la plataforma. Intenta más tarde.
            </p>
          </div>
        ) : filteredEstablishments.length === 0 ? (
          <div className="p-10 text-center rounded-[2rem] bg-white border border-stone-200/80 shadow-sm space-y-4">
            <p className="text-stone-600 text-sm">
              No encontramos ningún establecimiento que coincida con &quot;{searchQuery}&quot;.
            </p>
            <button
              type="button"
              onClick={handleClearSearch}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-300 hover:bg-stone-50 text-stone-700 text-sm font-medium transition cursor-pointer active:scale-[0.98]"
            >
              <span>Limpiar búsqueda</span>
            </button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[2rem] bg-white border border-stone-200/80 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-stone-200/80 bg-[#FAF9F6]/60">
                  <th
                    scope="col"
                    className="py-4 px-6 text-xs font-semibold uppercase tracking-wider text-stone-500"
                  >
                    Establecimiento
                  </th>
                  <th
                    scope="col"
                    className="py-4 px-6 text-right text-xs font-semibold uppercase tracking-wider text-stone-500"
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

                  return (
                    <tr
                      key={est.id}
                      onClick={() => handleSelectRow(est.id)}
                      className={`group border-b border-stone-100 last:border-b-0 transition-colors hover:bg-[#FAF9F6] active:bg-amber-50/40 ${
                        isBusy ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      <td className="py-5 px-6">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectRow(est.id);
                          }}
                          aria-label={`Seleccionar ${est.name}`}
                          className="w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2 rounded-xl cursor-pointer disabled:cursor-not-allowed"
                        >
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="text-base font-semibold text-stone-900 group-hover:text-[#B45309] transition-colors">
                              {est.name}
                            </span>
                            {isCurrent && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide bg-amber-500/10 text-[#B45309] border border-amber-600/20">
                                Actual
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-stone-500">
                            {isSelectingThis
                              ? 'Seleccionando...'
                              : est.open
                              ? 'Servicio disponible actualmente'
                              : 'Horario fuera de servicio'}
                          </p>
                        </button>
                      </td>
                      <td className="py-5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-3">
                          <span
                            className={`inline-flex items-center justify-center min-w-[5.25rem] px-2.5 py-1 rounded-full text-xs font-semibold tracking-wide ${
                              est.open
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                                : 'bg-stone-100 text-stone-600 border border-stone-200/70'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                                est.open ? 'bg-emerald-500 animate-pulse' : 'bg-stone-400'
                              }`}
                            />
                            {est.open ? 'Abierto' : 'Cerrado'}
                          </span>
                          <ArrowRight
                            size={16}
                            weight="bold"
                            aria-hidden="true"
                            className="w-4 shrink-0 text-stone-300 group-hover:text-[#B45309] group-hover:translate-x-0.5 transition-all"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
