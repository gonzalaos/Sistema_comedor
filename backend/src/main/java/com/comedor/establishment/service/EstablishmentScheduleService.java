package com.comedor.establishment.service;

import com.comedor.establishment.dto.DailyOperatingHoursDto;
import com.comedor.establishment.dto.EstablishmentSummaryDto;
import com.comedor.establishment.dto.OperatingHoursDto;
import com.comedor.establishment.dto.UpdateOperatingHoursRequest;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.model.EstablishmentOperatingHours;
import com.comedor.establishment.repository.EstablishmentOperatingHoursRepository;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.shared.exception.ApiException;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EstablishmentScheduleService {

    private static final LocalTime FULL_DAY_CLOSE = LocalTime.of(23, 59, 59);
    private static final String MISSING_DAYS_MESSAGE = "Debes configurar los 7 días de la semana.";
    private static final String MISSING_TIMES_MESSAGE = "Indica horario de apertura y cierre para cada día abierto.";
    private static final String INVALID_RANGE_MESSAGE = "El horario de cierre debe ser posterior al horario de apertura.";

    private final EstablishmentRepository establishmentRepository;
    private final EstablishmentOperatingHoursRepository operatingHoursRepository;
    private final Clock clock;

    public EstablishmentScheduleService(
            EstablishmentRepository establishmentRepository,
            EstablishmentOperatingHoursRepository operatingHoursRepository,
            Clock clock
    ) {
        this.establishmentRepository = establishmentRepository;
        this.operatingHoursRepository = operatingHoursRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public OperatingHoursDto getOperatingHours(UUID establishmentId) {
        Establishment establishment = findEstablishmentOrThrow(establishmentId);
        List<EstablishmentOperatingHours> hours = operatingHoursRepository.findByEstablishmentId(establishmentId);
        return toOperatingHoursDto(establishment, hours);
    }

    @Transactional
    public OperatingHoursDto updateOperatingHours(UUID establishmentId, UpdateOperatingHoursRequest request) {
        Map<DayOfWeek, DailyOperatingHoursDto> validatedDays = validateWeeklyPayload(request);
        Establishment establishment = findEstablishmentOrThrow(establishmentId);

        Map<DayOfWeek, EstablishmentOperatingHours> existingByDay = indexByDay(
                operatingHoursRepository.findByEstablishmentId(establishmentId)
        );
        List<EstablishmentOperatingHours> entitiesToSave = new ArrayList<>(DayOfWeek.values().length);

        for (DayOfWeek dayOfWeek : DayOfWeek.values()) {
            DailyOperatingHoursDto dto = validatedDays.get(dayOfWeek);
            EstablishmentOperatingHours entity = existingByDay.get(dayOfWeek);
            if (entity == null) {
                entity = new EstablishmentOperatingHours(
                        null,
                        establishment.getId(),
                        dayOfWeek,
                        dto.open(),
                        dto.openTime(),
                        dto.closeTime()
                );
            } else {
                entity.setOpen(dto.open());
                entity.setOpenTime(dto.open() ? dto.openTime() : null);
                entity.setCloseTime(dto.open() ? dto.closeTime() : null);
            }
            entitiesToSave.add(entity);
        }

        List<EstablishmentOperatingHours> saved = operatingHoursRepository.saveAll(entitiesToSave);
        return toOperatingHoursDto(establishment, saved);
    }

    @Transactional(readOnly = true)
    public EstablishmentScheduleSnapshot buildSummarySnapshot(Establishment establishment) {
        if (establishment == null) {
            return new EstablishmentScheduleSnapshot(false, null, List.of());
        }
        List<EstablishmentOperatingHours> hours = operatingHoursRepository.findByEstablishmentId(establishment.getId());
        return buildSnapshot(establishment, hours);
    }

    @Transactional(readOnly = true)
    public Map<UUID, EstablishmentScheduleSnapshot> buildSummarySnapshotsByEstablishmentIds(
            Collection<Establishment> establishments
    ) {
        Map<UUID, EstablishmentScheduleSnapshot> result = new HashMap<>();
        if (establishments == null || establishments.isEmpty()) {
            return result;
        }

        List<UUID> ids = establishments.stream().map(Establishment::getId).toList();
        Map<UUID, List<EstablishmentOperatingHours>> hoursByEstablishment = new HashMap<>();
        for (EstablishmentOperatingHours row : operatingHoursRepository.findByEstablishmentIdIn(ids)) {
            hoursByEstablishment
                    .computeIfAbsent(row.getEstablishmentId(), ignored -> new ArrayList<>())
                    .add(row);
        }

        for (Establishment establishment : establishments) {
            List<EstablishmentOperatingHours> hours = hoursByEstablishment.getOrDefault(establishment.getId(), List.of());
            result.put(establishment.getId(), buildSnapshot(establishment, hours));
        }
        return result;
    }

    public static EstablishmentSummaryDto toSummaryDto(
            Establishment establishment,
            EstablishmentScheduleSnapshot snapshot,
            boolean fallbackOpen
    ) {
        if (snapshot == null) {
            return new EstablishmentSummaryDto(establishment.getId(), establishment.getName(), fallbackOpen);
        }
        return new EstablishmentSummaryDto(
                establishment.getId(),
                establishment.getName(),
                snapshot.openNow(),
                snapshot.todayHours(),
                snapshot.operatingHours()
        );
    }

    @Transactional(readOnly = true)
    public boolean isOpenNow(Establishment establishment) {
        if (establishment == null || !establishment.isEnabled()) {
            return false;
        }
        List<EstablishmentOperatingHours> hours = operatingHoursRepository.findByEstablishmentId(establishment.getId());
        return evaluateOpenNow(establishment, hours);
    }

    @Transactional(readOnly = true)
    public Map<UUID, Boolean> evaluateOpenNowByEstablishmentIds(Collection<Establishment> establishments) {
        Map<UUID, Boolean> result = new HashMap<>();
        for (Map.Entry<UUID, EstablishmentScheduleSnapshot> entry : buildSummarySnapshotsByEstablishmentIds(establishments).entrySet()) {
            result.put(entry.getKey(), entry.getValue().openNow());
        }
        return result;
    }

    public record EstablishmentScheduleSnapshot(
            boolean openNow,
            DailyOperatingHoursDto todayHours,
            List<DailyOperatingHoursDto> operatingHours
    ) {
    }

    private Establishment findEstablishmentOrThrow(UUID establishmentId) {
        if (establishmentId == null) {
            throw ApiException.notFound("ESTABLISHMENT_UNAVAILABLE", "El establecimiento seleccionado no está disponible.");
        }
        return establishmentRepository.findById(establishmentId)
                .orElseThrow(() -> ApiException.notFound(
                        "ESTABLISHMENT_UNAVAILABLE",
                        "El establecimiento seleccionado no está disponible."
                ));
    }

    private Map<DayOfWeek, DailyOperatingHoursDto> validateWeeklyPayload(UpdateOperatingHoursRequest request) {
        if (request == null || request.days() == null || request.days().size() != DayOfWeek.values().length) {
            throw ApiException.badRequest(
                    "VALIDATION_ERROR",
                    MISSING_DAYS_MESSAGE,
                    Map.of("days", MISSING_DAYS_MESSAGE)
            );
        }

        Map<DayOfWeek, DailyOperatingHoursDto> byDay = new EnumMap<>(DayOfWeek.class);
        for (DailyOperatingHoursDto item : request.days()) {
            if (item == null || item.dayOfWeek() == null || byDay.containsKey(item.dayOfWeek())) {
                throw ApiException.badRequest(
                        "VALIDATION_ERROR",
                        MISSING_DAYS_MESSAGE,
                        Map.of("days", MISSING_DAYS_MESSAGE)
                );
            }
            byDay.put(item.dayOfWeek(), item);
        }

        Map<String, String> fieldErrors = new LinkedHashMap<>();
        String firstMessage = null;
        for (DayOfWeek dayOfWeek : DayOfWeek.values()) {
            DailyOperatingHoursDto dto = byDay.get(dayOfWeek);
            if (!dto.open()) {
                continue;
            }
            if (dto.openTime() == null || dto.closeTime() == null) {
                fieldErrors.put("days." + dayOfWeek.name(), MISSING_TIMES_MESSAGE);
                if (firstMessage == null) {
                    firstMessage = MISSING_TIMES_MESSAGE;
                }
            } else if (!dto.closeTime().isAfter(dto.openTime())) {
                fieldErrors.put("days." + dayOfWeek.name(), INVALID_RANGE_MESSAGE);
                if (firstMessage == null) {
                    firstMessage = INVALID_RANGE_MESSAGE;
                }
            }
        }

        if (!fieldErrors.isEmpty()) {
            throw ApiException.badRequest("VALIDATION_ERROR", firstMessage, fieldErrors);
        }
        return byDay;
    }

    private OperatingHoursDto toOperatingHoursDto(Establishment establishment, List<EstablishmentOperatingHours> hours) {
        EstablishmentScheduleSnapshot snapshot = buildSnapshot(establishment, hours);
        return new OperatingHoursDto(
                establishment.getId(),
                establishment.getName(),
                resolveTimezoneString(establishment),
                snapshot.openNow(),
                snapshot.operatingHours()
        );
    }

    private EstablishmentScheduleSnapshot buildSnapshot(
            Establishment establishment,
            List<EstablishmentOperatingHours> hours
    ) {
        List<DailyOperatingHoursDto> orderedDays = buildOrderedDailyDtos(establishment, hours);
        ZoneId zoneId = ZoneId.of(resolveTimezoneString(establishment));
        DayOfWeek todayDay = clock.instant().atZone(zoneId).getDayOfWeek();
        DailyOperatingHoursDto todayHours = orderedDays.stream()
                .filter(day -> day.dayOfWeek() == todayDay)
                .findFirst()
                .orElse(null);
        return new EstablishmentScheduleSnapshot(
                evaluateOpenNow(establishment, hours),
                todayHours,
                orderedDays
        );
    }

    private List<DailyOperatingHoursDto> buildOrderedDailyDtos(
            Establishment establishment,
            List<EstablishmentOperatingHours> hours
    ) {
        Map<DayOfWeek, EstablishmentOperatingHours> byDay = indexByDay(hours);
        List<DailyOperatingHoursDto> orderedDays = new ArrayList<>(DayOfWeek.values().length);

        for (DayOfWeek dayOfWeek : DayOfWeek.values()) {
            EstablishmentOperatingHours row = byDay.get(dayOfWeek);
            if (row != null) {
                orderedDays.add(new DailyOperatingHoursDto(
                        dayOfWeek,
                        row.isOpen(),
                        row.isOpen() ? row.getOpenTime() : null,
                        row.isOpen() ? row.getCloseTime() : null
                ));
            } else if (establishment.isOpen()) {
                orderedDays.add(new DailyOperatingHoursDto(dayOfWeek, true, LocalTime.MIDNIGHT, LocalTime.of(23, 59)));
            } else {
                orderedDays.add(new DailyOperatingHoursDto(dayOfWeek, false, null, null));
            }
        }
        return orderedDays;
    }

    private boolean evaluateOpenNow(Establishment establishment, List<EstablishmentOperatingHours> hours) {
        if (!establishment.isEnabled()) {
            return false;
        }
        // Preserve in-memory Establishment.open compatibility when no schedule rows exist
        if (hours == null || hours.isEmpty()) {
            return establishment.isOpen();
        }

        ZoneId zoneId = ZoneId.of(resolveTimezoneString(establishment));
        ZonedDateTime currentZoned = clock.instant().atZone(zoneId);
        EstablishmentOperatingHours todaySchedule = indexByDay(hours).get(currentZoned.getDayOfWeek());
        if (todaySchedule == null || !todaySchedule.isOpen()) {
            return false;
        }

        LocalTime openTime = todaySchedule.getOpenTime();
        LocalTime closeTime = todaySchedule.getCloseTime();
        if (openTime == null || closeTime == null) {
            return false;
        }
        if (openTime.equals(LocalTime.MIDNIGHT) && closeTime.equals(FULL_DAY_CLOSE)) {
            return true;
        }

        LocalTime nowTime = currentZoned.toLocalTime();
        return !nowTime.isBefore(openTime) && nowTime.isBefore(closeTime);
    }

    private String resolveTimezoneString(Establishment establishment) {
        String tz = establishment.getTimezone();
        return (tz != null && !tz.isBlank()) ? tz : Establishment.DEFAULT_TIMEZONE;
    }

    private Map<DayOfWeek, EstablishmentOperatingHours> indexByDay(List<EstablishmentOperatingHours> hours) {
        Map<DayOfWeek, EstablishmentOperatingHours> map = new EnumMap<>(DayOfWeek.class);
        if (hours != null) {
            for (EstablishmentOperatingHours row : hours) {
                if (row.getDayOfWeek() != null) {
                    map.put(row.getDayOfWeek(), row);
                }
            }
        }
        return map;
    }
}
