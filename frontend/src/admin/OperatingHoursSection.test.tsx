import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { OperatingHoursSection } from './OperatingHoursSection';
import * as apiClientModule from '../api/apiClient';
import { ApiError } from '../api/apiClient';
import { OperatingHoursResponse } from '../api/types';

const SAMPLE_SCHEDULE: OperatingHoursResponse = {
  establishmentId: 'est-1',
  establishmentName: 'Comedor Central',
  timezone: 'America/Argentina/Buenos_Aires',
  openNow: true,
  days: [
    { dayOfWeek: 'MONDAY', open: true, openTime: '08:00', closeTime: '16:00' },
    { dayOfWeek: 'TUESDAY', open: true, openTime: '08:00', closeTime: '16:00' },
    { dayOfWeek: 'WEDNESDAY', open: true, openTime: '08:00', closeTime: '16:00' },
    { dayOfWeek: 'THURSDAY', open: true, openTime: '08:00', closeTime: '16:00' },
    { dayOfWeek: 'FRIDAY', open: true, openTime: '08:00', closeTime: '15:30' },
    { dayOfWeek: 'SATURDAY', open: false, openTime: null, closeTime: null },
    { dayOfWeek: 'SUNDAY', open: false, openTime: null, closeTime: null },
  ],
};

describe('OperatingHoursSection', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const renderSection = (onScheduleUpdated = vi.fn()) => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    return {
      onScheduleUpdated,
      ...render(
        <QueryClientProvider client={queryClient}>
          <OperatingHoursSection onScheduleUpdated={onScheduleUpdated} />
        </QueryClientProvider>
      ),
    };
  };

  it('renders loading skeleton and then displays Monday to Sunday timetable with mono time inputs', async () => {
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue(SAMPLE_SCHEDULE);

    renderSection();

    expect(screen.getByTestId('operating-hours-skeleton')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Lunes')).toBeInTheDocument();
    });

    expect(screen.getByText('Domingo')).toBeInTheDocument();

    const mondayOpenInput = screen.getByLabelText('Apertura Lunes') as HTMLInputElement;
    const mondayCloseInput = screen.getByLabelText('Cierre Lunes') as HTMLInputElement;
    const sundayOpenInput = screen.getByLabelText('Apertura Domingo') as HTMLInputElement;

    expect(mondayOpenInput.value).toBe('08:00');
    expect(mondayCloseInput.value).toBe('16:00');
    expect(mondayOpenInput.className).toContain('font-mono');
    expect(mondayOpenInput.className).toContain('tabular-nums');
    expect(mondayOpenInput.className).toContain('text-xs');
    expect(sundayOpenInput).toBeDisabled();
    expect(screen.getByRole('button', { name: /guardar horarios/i })).toBeDisabled();
  });

  it('shows inline Spanish validation error when closeTime <= openTime without submitting PUT', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue(SAMPLE_SCHEDULE);
    const putSpy = vi.spyOn(apiClientModule.apiClient, 'put');

    renderSection();

    await waitFor(() => {
      expect(screen.getByLabelText('Cierre Lunes')).toBeInTheDocument();
    });

    const mondayCloseInput = screen.getByLabelText('Cierre Lunes');
    fireEvent.change(mondayCloseInput, { target: { value: '07:30' } });

    await user.click(screen.getByRole('button', { name: /guardar horarios/i }));

    expect(
      screen.getByText('El horario de cierre debe ser posterior al horario de apertura.')
    ).toBeInTheDocument();
    expect(putSpy).not.toHaveBeenCalled();
  });

  it('renders server-side fieldErrors returned by PUT /admin/establishment/operating-hours', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue(SAMPLE_SCHEDULE);
    vi.spyOn(apiClientModule.apiClient, 'put').mockRejectedValue(
      new ApiError(400, {
        code: 'VALIDATION_ERROR',
        message: 'El horario de cierre debe ser posterior al horario de apertura.',
        fieldErrors: {
          'days.TUESDAY': 'El horario de cierre debe ser posterior al horario de apertura.',
        },
        timestamp: '2026-12-03T11:00:00Z',
      })
    );

    renderSection();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /guardar horarios/i })).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Cierre Martes'), { target: { value: '17:00' } });
    await user.click(screen.getByRole('button', { name: /guardar horarios/i }));

    await waitFor(() => {
      expect(
        screen.getAllByText('El horario de cierre debe ser posterior al horario de apertura.').length
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it('allows saving all 7 days closed and calls onScheduleUpdated with live openNow state', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClientModule.apiClient, 'get').mockResolvedValue(SAMPLE_SCHEDULE);

    const allClosedResponse: OperatingHoursResponse = {
      ...SAMPLE_SCHEDULE,
      openNow: false,
      days: SAMPLE_SCHEDULE.days.map((d) => ({
        dayOfWeek: d.dayOfWeek,
        open: false,
        openTime: null,
        closeTime: null,
      })),
    };
    const putSpy = vi.spyOn(apiClientModule.apiClient, 'put').mockResolvedValue(allClosedResponse);

    const { onScheduleUpdated } = renderSection();

    await waitFor(() => {
      expect(screen.getByRole('switch', { name: /estado de lunes/i })).toBeInTheDocument();
    });

    for (const dayLabel of ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes']) {
      const toggle = screen.getByRole('switch', { name: new RegExp(`estado de ${dayLabel}`, 'i') });
      await user.click(toggle);
    }

    await user.click(screen.getByRole('button', { name: /guardar horarios/i }));

    await waitFor(() => {
      expect(putSpy).toHaveBeenCalledWith(
        '/admin/establishment/operating-hours',
        expect.objectContaining({
          days: expect.arrayContaining([
            { dayOfWeek: 'MONDAY', open: false, openTime: null, closeTime: null },
            { dayOfWeek: 'SUNDAY', open: false, openTime: null, closeTime: null },
          ]),
        })
      );
    });

    expect(onScheduleUpdated).toHaveBeenCalledWith(false);
    expect(screen.getByRole('status')).toHaveTextContent(/horarios actualizados/i);
  });
});
