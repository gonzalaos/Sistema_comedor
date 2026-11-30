import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MagnifyingGlass, XCircle, ArrowRight, WarningCircle, Storefront, ArrowClockwise } from '@phosphor-icons/react';
import { apiClient } from '../api/apiClient';
import { EstablishmentSummary } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { normalizeForSearch } from './normalizeText';

export const EstablishmentSelectPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { setActiveEstablishment, staleNotice, clearStaleNotice } = useAuth();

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
  });

  const selectMutation = useMutation({
    mutationFn: (establishmentId: string) =>
      apiClient.put<EstablishmentSummary>('/diner/active-establishment', { establishmentId }),
    onSuccess: (updatedVenue) => {
      clearStaleNotice();
      setActiveEstablishment(updatedVenue);
      navigate('/');
    },
    onError: (err: any) => {
      if (err?.code === 'ESTABLISHMENT_UNAVAILABLE') {
        setErrorMessage('El establecimiento seleccionado ya no está disponible.');
        queryClient.invalidateQueries({ queryKey: ['establishments'] });
      } else {
        setErrorMessage('No pudimos completar la solicitud. Intenta nuevamente.');
      }
    },
  });

  const filteredEstablishments = useMemo(() => {
    if (!searchQuery.trim()) return establishments;
    const normalizedQuery = normalizeForSearch(searchQuery);
    return establishments.filter((e) =>
      normalizeForSearch(e.name).includes(normalizedQuery)
    );
  }, [establishments, searchQuery]);

  return (
    <div className="min-h-[100dvh] bg-[#FAF9F6] text-[#18181B] py-10 px-4 sm:px-6 lg:px-8 selection:bg-[#B45309]/20 selection:text-[#B45309]">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header section */}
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

        {/* Notices & Alerts */}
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

        {/* Search bar */}
        <div className="relative">
          <MagnifyingGlass
            size={20}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nombre (ej. Central, Unión...)"
            className="w-full pl-12 pr-10 py-3.5 rounded-2xl border border-stone-200/80 bg-white text-stone-900 placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#B45309] shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-1 rounded-lg"
            >
              <XCircle size={18} weight="fill" />
            </button>
          )}
        </div>

        {/* Content Section */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 rounded-[2rem] bg-stone-200/60 animate-pulse border border-stone-200"
              />
            ))}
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
              onClick={() => setSearchQuery('')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-300 hover:bg-stone-50 text-stone-700 text-sm font-medium transition cursor-pointer active:scale-[0.98]"
            >
              <span>Limpiar búsqueda</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredEstablishments.map((est) => (
              <div
                key={est.id}
                className="group p-6 rounded-[2rem] bg-white border border-stone-200/80 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.04)] hover:shadow-[0_20px_40px_-10px_rgba(0,0,0,0.08)] transition-all flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-stone-900 group-hover:text-[#B45309] transition-colors">
                      {est.name}
                    </h2>
                    <p className="mt-1 text-xs text-stone-500">
                      {est.open ? 'Servicio disponible actualmente' : 'Horario fuera de servicio'}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold tracking-wide ${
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
                </div>

                <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-end">
                  <button
                    type="button"
                    disabled={selectMutation.isPending}
                    onClick={() => selectMutation.mutate(est.id)}
                    aria-label={`Seleccionar ${est.name}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#B45309] hover:bg-[#92400e] text-white text-xs font-semibold transition-all shadow-sm active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                  >
                    <span>
                      {selectMutation.isPending && selectMutation.variables === est.id
                        ? 'Seleccionando...'
                        : 'Seleccionar'}
                    </span>
                    <ArrowRight size={14} weight="bold" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
