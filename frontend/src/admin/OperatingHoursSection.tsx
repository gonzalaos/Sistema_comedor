import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowClockwise, Clock } from '@phosphor-icons/react';
import { apiClient, ApiError } from '../api/apiClient';
import {
  DailyOperatingHours,
  DayOfWeek,
  OperatingHoursResponse,
  UpdateOperatingHoursPayload,
} from '../api/types';
import { AlertBanner } from '../components/ui/AlertBanner';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { SurfaceCard } from '../components/ui/SurfaceCard';

interface OperatingHoursSectionProps {
  onScheduleUpdated?: (openNow: boolean) => void;
}

const DAY_ORDER: DayOfWeek[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

const DAY_LABELS: Record<DayOfWeek, string> = {
  MONDAY: 'Lunes',
  TUESDAY: 'Martes',
  WEDNESDAY: 'Miércoles',
  THURSDAY: 'Jueves',
  FRIDAY: 'Viernes',
  SATURDAY: 'Sábado',
  SUNDAY: 'Domingo',
};

const DEFAULT_OPEN_TIME = '08:00';
const DEFAULT_CLOSE_TIME = '16:00';

export const OperatingHoursSection: React.FC<OperatingHoursSectionProps> = ({
  onScheduleUpdated,
}) => {
  const queryClient = useQueryClient();
  const [days, setDays] = useState<DailyOperatingHours[]>([]);
  const [dayErrors, setDayErrors] = useState<Partial<Record<DayOfWeek, string>>>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!saveSuccess) {
      return;
    }
    const timer = window.setTimeout(() => setSaveSuccess(null), 4000);
    return () => window.clearTimeout(timer);
  }, [saveSuccess]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'operating-hours'],
    queryFn: () => apiClient.get<OperatingHoursResponse>('/admin/establishment/operating-hours'),
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!data?.days) {
      return;
    }
    const byDay = new Map(data.days.map((d) => [d.dayOfWeek, d]));
    const ordered = DAY_ORDER.map(
      (day) =>
        byDay.get(day) ?? {
          dayOfWeek: day,
          open: false,
          openTime: null,
          closeTime: null,
        }
    );
    setDays(ordered);
    setDayErrors({});
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: (payload: UpdateOperatingHoursPayload) =>
      apiClient.put<OperatingHoursResponse>('/admin/establishment/operating-hours', payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(['admin', 'operating-hours'], updated);
      setBannerError(null);
      setDayErrors({});
      setSaveSuccess('Horarios actualizados correctamente.');
      onScheduleUpdated?.(updated.openNow);
    },
    onError: (err) => {
      setSaveSuccess(null);
      if (err instanceof ApiError) {
        const mappedErrors: Partial<Record<DayOfWeek, string>> = {};
        if (err.fieldErrors) {
          for (const [key, msg] of Object.entries(err.fieldErrors)) {
            if (key.startsWith('days.')) {
              const dayKey = key.slice(5) as DayOfWeek;
              if (DAY_ORDER.includes(dayKey)) {
                mappedErrors[dayKey] = msg;
              }
            }
          }
        }
        setDayErrors(mappedErrors);
        setBannerError(
          Object.keys(mappedErrors).length > 0
            ? 'Revisa los horarios marcados en rojo antes de guardar.'
            : err.message
        );
      } else {
        setBannerError('No pudimos guardar los horarios. Intenta nuevamente.');
      }
    },
  });

  const handleToggleDay = (dayOfWeek: DayOfWeek) => {
    setSaveSuccess(null);
    setBannerError(null);
    setDayErrors((prev) => {
      const next = { ...prev };
      delete next[dayOfWeek];
      return next;
    });

    setDays((prev) =>
      prev.map((day) => {
        if (day.dayOfWeek !== dayOfWeek) {
          return day;
        }
        const nextOpen = !day.open;
        return {
          ...day,
          open: nextOpen,
          openTime: nextOpen ? day.openTime || DEFAULT_OPEN_TIME : null,
          closeTime: nextOpen ? day.closeTime || DEFAULT_CLOSE_TIME : null,
        };
      })
    );
  };

  const handleTimeChange = (
    dayOfWeek: DayOfWeek,
    field: 'openTime' | 'closeTime',
    value: string
  ) => {
    setSaveSuccess(null);
    setBannerError(null);
    setDayErrors((prev) => {
      const next = { ...prev };
      delete next[dayOfWeek];
      return next;
    });

    setDays((prev) =>
      prev.map((day) =>
        day.dayOfWeek === dayOfWeek
          ? { ...day, [field]: value === '' ? null : value }
          : day
      )
    );
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setSaveSuccess(null);

    const validationErrors: Partial<Record<DayOfWeek, string>> = {};
    for (const day of days) {
      if (!day.open) {
        continue;
      }
      if (!day.openTime || !day.closeTime) {
        validationErrors[day.dayOfWeek] =
          'Indica horario de apertura y cierre para cada día abierto.';
      } else if (day.closeTime <= day.openTime) {
        validationErrors[day.dayOfWeek] =
          'El horario de cierre debe ser posterior al horario de apertura.';
      }
    }

    if (Object.keys(validationErrors).length > 0) {
      setDayErrors(validationErrors);
      setBannerError('Revisa los horarios marcados en rojo antes de guardar.');
      return;
    }

    setDayErrors({});
    setBannerError(null);

    const normalizedDays = days.map((day) => ({
      dayOfWeek: day.dayOfWeek,
      open: day.open,
      openTime: day.open ? day.openTime : null,
      closeTime: day.open ? day.closeTime : null,
    }));

    saveMutation.mutate({ days: normalizedDays });
  };

  const hasChanges = Boolean(
    data &&
      days.some((day) => {
        const baseline = data.days.find((item) => item.dayOfWeek === day.dayOfWeek);
        if (!baseline) {
          return true;
        }
        const currentOpen = day.open;
        const currentOpenTime = currentOpen ? day.openTime : null;
        const currentCloseTime = currentOpen ? day.closeTime : null;
        return (
          baseline.open !== currentOpen ||
          (baseline.open ? baseline.openTime : null) !== currentOpenTime ||
          (baseline.open ? baseline.closeTime : null) !== currentCloseTime
        );
      })
  );

  if (isLoading) {
    return (
      <SurfaceCard className="p-6">
        <div data-testid="operating-hours-skeleton" className="space-y-3">
          {DAY_ORDER.map((day) => (
            <div
              key={day}
              className="h-14 rounded-xl bg-[#E2E8F0] animate-pulse motion-reduce:animate-none"
            />
          ))}
        </div>
      </SurfaceCard>
    );
  }

  if (isError || !data) {
    const loadMessage =
      error instanceof ApiError
        ? error.message
        : 'No pudimos cargar los días y horarios de atención.';

    return (
      <SurfaceCard className="p-6 space-y-4">
        <AlertBanner variant="error" message={loadMessage} />
        <div>
          <SecondaryButton type="button" onClick={() => refetch()}>
            <ArrowClockwise size={16} aria-hidden="true" />
            <span>Reintentar</span>
          </SecondaryButton>
        </div>
      </SurfaceCard>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {(bannerError || saveSuccess) && (
        <div className="fixed bottom-5 right-5 z-50 !m-0 w-[calc(100%-2.5rem)] max-w-sm space-y-2">
          {bannerError && (
            <div className="shadow-lg rounded-xl">
              <AlertBanner
                variant="error"
                message={bannerError}
                onDismiss={() => setBannerError(null)}
              />
            </div>
          )}
          {saveSuccess && (
            <div className="shadow-lg rounded-xl">
              <AlertBanner
                variant="success"
                role="status"
                message={saveSuccess}
                onDismiss={() => setSaveSuccess(null)}
              />
            </div>
          )}
        </div>
      )}

      <SurfaceCard className="p-0 overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center bg-[#F8FAFC]">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#475569]">
            <Clock size={16} className="text-[#2563EB]" aria-hidden="true" />
            <span>Grilla semanal</span>
          </div>
        </div>

        <div className="divide-y divide-[#E2E8F0]">
          {days.map((day) => {
            const label = DAY_LABELS[day.dayOfWeek];
            const errorMsg = dayErrors[day.dayOfWeek];
            const openInputId = `open-${day.dayOfWeek}`;
            const closeInputId = `close-${day.dayOfWeek}`;

            return (
              <div
                key={day.dayOfWeek}
                className="px-6 py-4 bg-white hover:bg-[#F8FAFC]/60 transition-colors"
              >
                <div className="grid grid-cols-1 sm:grid-cols-[110px_140px_1fr] items-center gap-x-6 gap-y-3">
                  <span className="text-sm font-semibold text-[#0F172A]">{label}</span>

                  <div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={day.open}
                      aria-label={`Estado de ${label}`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleToggleDay(day.dayOfWeek)}
                      className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 ${
                        day.open
                          ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                          day.open ? 'bg-[#2563EB] justify-end' : 'bg-[#CBD5E1] justify-start'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
                      </span>
                      <span>{day.open ? 'Operativo' : 'Sin servicio'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2.5">
                      <label htmlFor={openInputId} className="text-xs font-medium text-[#475569]">
                        Apertura
                      </label>
                      <input
                        id={openInputId}
                        aria-label={`Apertura ${label}`}
                        type="time"
                        value={day.openTime ?? ''}
                        disabled={!day.open}
                        onChange={(e) => handleTimeChange(day.dayOfWeek, 'openTime', e.target.value)}
                        aria-invalid={Boolean(errorMsg)}
                        aria-describedby={errorMsg ? `hours-error-${day.dayOfWeek}` : undefined}
                        className={`min-h-[44px] font-mono tabular-nums text-xs px-3 py-2 rounded-xl border bg-[#F8FAFC] text-[#0F172A] transition duration-150 focus:bg-white focus:outline-none disabled:bg-[#F1F5F9] disabled:border-[#E2E8F0] disabled:text-[#64748B] disabled:cursor-not-allowed ${
                          errorMsg
                            ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626]'
                            : 'border-[#CBD5E1] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]'
                        }`}
                      />
                    </div>

                    <div className="flex items-center gap-2.5">
                      <label htmlFor={closeInputId} className="text-xs font-medium text-[#475569]">
                        Cierre
                      </label>
                      <input
                        id={closeInputId}
                        aria-label={`Cierre ${label}`}
                        type="time"
                        value={day.closeTime ?? ''}
                        disabled={!day.open}
                        onChange={(e) => handleTimeChange(day.dayOfWeek, 'closeTime', e.target.value)}
                        aria-invalid={Boolean(errorMsg)}
                        aria-describedby={errorMsg ? `hours-error-${day.dayOfWeek}` : undefined}
                        className={`min-h-[44px] font-mono tabular-nums text-xs px-3 py-2 rounded-xl border bg-[#F8FAFC] text-[#0F172A] transition duration-150 focus:bg-white focus:outline-none disabled:bg-[#F1F5F9] disabled:border-[#E2E8F0] disabled:text-[#64748B] disabled:cursor-not-allowed ${
                          errorMsg
                            ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626]'
                            : 'border-[#CBD5E1] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]'
                        }`}
                      />
                    </div>
                  </div>

                  {errorMsg && (
                    <p
                      id={`hours-error-${day.dayOfWeek}`}
                      role="alert"
                      className="text-xs font-medium text-[#DC2626] sm:col-start-3"
                    >
                      {errorMsg}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-xs text-[#475569]">
            Los comensales verán el estado abierto o cerrado en vivo según este cronograma.
          </p>
          <PrimaryButton
            type="submit"
            fullWidth={false}
            disabled={!hasChanges}
            isLoading={saveMutation.isPending}
            className="sm:px-6 gap-2"
          >
            <span>Guardar horarios</span>
          </PrimaryButton>
        </div>
      </SurfaceCard>
    </form>
  );
};
