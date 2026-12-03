package com.comedor.establishment.service;

import com.comedor.establishment.dto.DailyOperatingHoursDto;
import com.comedor.establishment.dto.OperatingHoursDto;
import com.comedor.establishment.dto.UpdateOperatingHoursRequest;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.model.EstablishmentOperatingHours;
import com.comedor.establishment.repository.EstablishmentOperatingHoursRepository;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.shared.exception.ApiException;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EstablishmentScheduleServiceTest {

    private static final ZoneId BUENOS_AIRES = ZoneId.of("America/Argentina/Buenos_Aires");

    @Mock
    private EstablishmentRepository establishmentRepository;

    @Mock
    private EstablishmentOperatingHoursRepository operatingHoursRepository;

    @Test
    @DisplayName("Should retrieve 7 days ordered Monday through Sunday with dynamic openNow status")
    void shouldRetrieveOrderedSevenDaySchedule() {
        UUID establishmentId = UUID.randomUUID();
        Establishment venue = new Establishment(establishmentId, "Comedor Central", "comedor central", true, true);
        // Thursday 2026-12-03T10:30:00-03:00 in Buenos Aires
        Clock fixedClock = Clock.fixed(Instant.parse("2026-12-03T13:30:00Z"), ZoneId.of("UTC"));
        EstablishmentScheduleService service = new EstablishmentScheduleService(
                establishmentRepository,
                operatingHoursRepository,
                fixedClock
        );

        List<EstablishmentOperatingHours> unorderedHours = List.of(
                new EstablishmentOperatingHours(UUID.randomUUID(), establishmentId, DayOfWeek.SUNDAY, false, null, null),
                new EstablishmentOperatingHours(UUID.randomUUID(), establishmentId, DayOfWeek.THURSDAY, true, LocalTime.of(8, 0), LocalTime.of(16, 0)),
                new EstablishmentOperatingHours(UUID.randomUUID(), establishmentId, DayOfWeek.MONDAY, true, LocalTime.of(8, 0), LocalTime.of(16, 0)),
                new EstablishmentOperatingHours(UUID.randomUUID(), establishmentId, DayOfWeek.SATURDAY, false, null, null),
                new EstablishmentOperatingHours(UUID.randomUUID(), establishmentId, DayOfWeek.WEDNESDAY, true, LocalTime.of(8, 0), LocalTime.of(16, 0)),
                new EstablishmentOperatingHours(UUID.randomUUID(), establishmentId, DayOfWeek.FRIDAY, true, LocalTime.of(8, 0), LocalTime.of(15, 30)),
                new EstablishmentOperatingHours(UUID.randomUUID(), establishmentId, DayOfWeek.TUESDAY, true, LocalTime.of(8, 0), LocalTime.of(16, 0))
        );

        when(establishmentRepository.findById(establishmentId)).thenReturn(Optional.of(venue));
        when(operatingHoursRepository.findByEstablishmentId(establishmentId)).thenReturn(unorderedHours);

        OperatingHoursDto result = service.getOperatingHours(establishmentId);

        assertThat(result.establishmentId()).isEqualTo(establishmentId);
        assertThat(result.establishmentName()).isEqualTo("Comedor Central");
        assertThat(result.timezone()).isEqualTo("America/Argentina/Buenos_Aires");
        assertThat(result.openNow()).isTrue();
        assertThat(result.days()).extracting(DailyOperatingHoursDto::dayOfWeek)
                .containsExactly(DayOfWeek.values());
        assertThat(result.days().get(6).open()).isFalse();
        assertThat(result.days().get(6).openTime()).isNull();
    }

    @Test
    @DisplayName("Should reject update when an open day has closeTime equal to or before openTime")
    void shouldRejectWhenCloseTimeNotAfterOpenTime() {
        UUID establishmentId = UUID.randomUUID();
        Clock fixedClock = Clock.fixed(Instant.parse("2026-12-03T13:30:00Z"), BUENOS_AIRES);
        EstablishmentScheduleService service = new EstablishmentScheduleService(
                establishmentRepository,
                operatingHoursRepository,
                fixedClock
        );

        List<DailyOperatingHoursDto> invalidDays = new ArrayList<>();
        for (DayOfWeek day : DayOfWeek.values()) {
            if (day == DayOfWeek.MONDAY) {
                invalidDays.add(new DailyOperatingHoursDto(day, true, LocalTime.of(16, 0), LocalTime.of(16, 0)));
            } else {
                invalidDays.add(new DailyOperatingHoursDto(day, false, null, null));
            }
        }

        assertThatThrownBy(() -> service.updateOperatingHours(establishmentId, new UpdateOperatingHoursRequest(invalidDays)))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> {
                    ApiException apiEx = (ApiException) ex;
                    assertThat(apiEx.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(apiEx.getCode()).isEqualTo("VALIDATION_ERROR");
                    assertThat(apiEx.getFieldErrors()).containsEntry(
                            "days.MONDAY",
                            "El horario de cierre debe ser posterior al horario de apertura."
                    );
                });

        verify(operatingHoursRepository, never()).saveAll(anyList());
    }

    @Test
    @DisplayName("Should persist all seven days closed and compute openNow as false")
    void shouldPersistAllSevenDaysClosed() {
        UUID establishmentId = UUID.randomUUID();
        Establishment venue = new Establishment(establishmentId, "Comedor Norte", "comedor norte", true, true);
        Clock fixedClock = Clock.fixed(Instant.parse("2026-12-03T13:30:00Z"), BUENOS_AIRES);
        EstablishmentScheduleService service = new EstablishmentScheduleService(
                establishmentRepository,
                operatingHoursRepository,
                fixedClock
        );

        List<DailyOperatingHoursDto> allClosed = new ArrayList<>();
        List<EstablishmentOperatingHours> existingRows = new ArrayList<>();
        for (DayOfWeek day : DayOfWeek.values()) {
            allClosed.add(new DailyOperatingHoursDto(day, false, LocalTime.of(8, 0), LocalTime.of(12, 0)));
            existingRows.add(new EstablishmentOperatingHours(
                    UUID.randomUUID(),
                    establishmentId,
                    day,
                    true,
                    LocalTime.of(8, 0),
                    LocalTime.of(18, 0)
            ));
        }

        when(establishmentRepository.findById(establishmentId)).thenReturn(Optional.of(venue));
        when(operatingHoursRepository.findByEstablishmentId(establishmentId)).thenReturn(existingRows);
        when(operatingHoursRepository.saveAll(anyList())).thenAnswer(invocation -> invocation.getArgument(0));

        OperatingHoursDto updated = service.updateOperatingHours(establishmentId, new UpdateOperatingHoursRequest(allClosed));

        assertThat(updated.openNow()).isFalse();
        assertThat(updated.days()).hasSize(7);
        assertThat(updated.days()).allSatisfy(day -> {
            assertThat(day.open()).isFalse();
            assertThat(day.openTime()).isNull();
            assertThat(day.closeTime()).isNull();
        });

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<EstablishmentOperatingHours>> savedCaptor = ArgumentCaptor.forClass(List.class);
        verify(operatingHoursRepository).saveAll(savedCaptor.capture());
        assertThat(savedCaptor.getValue()).allSatisfy(entity -> assertThat(entity.isOpen()).isFalse());
    }

    @Test
    @DisplayName("Should evaluate inclusive openTime, exclusive closeTime, 24/7, timezone, and enabled flag deterministically")
    void shouldEvaluateOpenBoundariesInBuenosAiresTimezone() {
        UUID establishmentId = UUID.randomUUID();
        Establishment enabledVenue = new Establishment(establishmentId, "Comedor Central", "comedor central", true, false);
        Establishment disabledVenue = new Establishment(establishmentId, "Comedor Cerrado", "comedor cerrado", false, true);

        // Thursday 2026-12-03 in Buenos Aires: 08:00 inclusive, 16:00 exclusive
        List<EstablishmentOperatingHours> standardHours = List.of(
                new EstablishmentOperatingHours(UUID.randomUUID(), establishmentId, DayOfWeek.THURSDAY, true, LocalTime.of(8, 0), LocalTime.of(16, 0)),
                new EstablishmentOperatingHours(UUID.randomUUID(), establishmentId, DayOfWeek.WEDNESDAY, false, null, null)
        );
        when(operatingHoursRepository.findByEstablishmentId(establishmentId)).thenReturn(standardHours);

        // 08:00:00 ART = 11:00:00Z -> inclusive
        EstablishmentScheduleService atOpenService = new EstablishmentScheduleService(
                establishmentRepository,
                operatingHoursRepository,
                Clock.fixed(Instant.parse("2026-12-03T11:00:00Z"), ZoneId.of("UTC"))
        );
        assertThat(atOpenService.isOpenNow(enabledVenue)).isTrue();
        assertThat(atOpenService.isOpenNow(disabledVenue)).isFalse();

        // 16:00:00 ART = 19:00:00Z -> exclusive
        EstablishmentScheduleService atCloseService = new EstablishmentScheduleService(
                establishmentRepository,
                operatingHoursRepository,
                Clock.fixed(Instant.parse("2026-12-03T19:00:00Z"), ZoneId.of("UTC"))
        );
        assertThat(atCloseService.isOpenNow(enabledVenue)).isFalse();

        // 2026-12-03T02:00:00Z is Wednesday 23:00:00 in Buenos Aires (closed)
        EstablishmentScheduleService midnightCrossingService = new EstablishmentScheduleService(
                establishmentRepository,
                operatingHoursRepository,
                Clock.fixed(Instant.parse("2026-12-03T02:00:00Z"), ZoneId.of("UTC"))
        );
        assertThat(midnightCrossingService.isOpenNow(enabledVenue)).isFalse();

        // 24/7 schedule remains open even at 23:59:59 ART
        List<EstablishmentOperatingHours> alwaysOpenHours = List.of(
                new EstablishmentOperatingHours(UUID.randomUUID(), establishmentId, DayOfWeek.THURSDAY, true, LocalTime.MIDNIGHT, LocalTime.of(23, 59, 59))
        );
        when(operatingHoursRepository.findByEstablishmentId(establishmentId)).thenReturn(alwaysOpenHours);
        EstablishmentScheduleService endOfDayService = new EstablishmentScheduleService(
                establishmentRepository,
                operatingHoursRepository,
                Clock.fixed(Instant.parse("2026-12-04T02:59:59Z"), ZoneId.of("UTC"))
        );
        assertThat(endOfDayService.isOpenNow(enabledVenue)).isTrue();
    }

    @Test
    @DisplayName("Should reject access when target establishment does not exist")
    void shouldRejectMissingEstablishment() {
        UUID missingId = UUID.randomUUID();
        Clock fixedClock = Clock.fixed(Instant.parse("2026-12-03T13:30:00Z"), BUENOS_AIRES);
        EstablishmentScheduleService service = new EstablishmentScheduleService(
                establishmentRepository,
                operatingHoursRepository,
                fixedClock
        );

        when(establishmentRepository.findById(missingId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getOperatingHours(missingId))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    @DisplayName("Should build batch summary snapshots with todayHours and ordered weekly operatingHours")
    void shouldBuildSummarySnapshotsWithTodayAndWeeklyHours() {
        UUID centralId = UUID.randomUUID();
        UUID norteId = UUID.randomUUID();
        Establishment central = new Establishment(centralId, "Comedor Central", "comedor central", true, false);
        Establishment norte = new Establishment(norteId, "Comedor Norte", "comedor norte", true, false);

        // Thursday 2026-12-03T13:30:00Z -> Thursday 10:30 ART
        Clock fixedClock = Clock.fixed(Instant.parse("2026-12-03T13:30:00Z"), ZoneId.of("UTC"));
        EstablishmentScheduleService service = new EstablishmentScheduleService(
                establishmentRepository,
                operatingHoursRepository,
                fixedClock
        );

        List<EstablishmentOperatingHours> batchRows = new ArrayList<>();
        for (DayOfWeek day : DayOfWeek.values()) {
            batchRows.add(new EstablishmentOperatingHours(
                    UUID.randomUUID(),
                    centralId,
                    day,
                    day != DayOfWeek.SUNDAY,
                    day != DayOfWeek.SUNDAY ? LocalTime.of(8, 0) : null,
                    day != DayOfWeek.SUNDAY ? LocalTime.of(16, 0) : null
            ));
            batchRows.add(new EstablishmentOperatingHours(UUID.randomUUID(), norteId, day, false, null, null));
        }

        when(operatingHoursRepository.findByEstablishmentIdIn(List.of(centralId, norteId))).thenReturn(batchRows);

        Map<UUID, EstablishmentScheduleService.EstablishmentScheduleSnapshot> snapshots =
                service.buildSummarySnapshotsByEstablishmentIds(List.of(central, norte));

        EstablishmentScheduleService.EstablishmentScheduleSnapshot centralSnap = snapshots.get(centralId);
        assertThat(centralSnap.openNow()).isTrue();
        assertThat(centralSnap.todayHours()).isEqualTo(
                new DailyOperatingHoursDto(DayOfWeek.THURSDAY, true, LocalTime.of(8, 0), LocalTime.of(16, 0))
        );
        assertThat(centralSnap.operatingHours()).hasSize(7);
        assertThat(centralSnap.operatingHours().get(0).dayOfWeek()).isEqualTo(DayOfWeek.MONDAY);
        assertThat(centralSnap.operatingHours().get(6).open()).isFalse();

        EstablishmentScheduleService.EstablishmentScheduleSnapshot norteSnap = snapshots.get(norteId);
        assertThat(norteSnap.openNow()).isFalse();
        assertThat(norteSnap.todayHours()).isEqualTo(
                new DailyOperatingHoursDto(DayOfWeek.THURSDAY, false, null, null)
        );
        assertThat(norteSnap.operatingHours()).hasSize(7);
    }
}
