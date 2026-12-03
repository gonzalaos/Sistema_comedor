package com.comedor.establishment.service;

import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.dto.DailyOperatingHoursDto;
import com.comedor.establishment.dto.EstablishmentSummaryDto;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.shared.exception.ApiException;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EstablishmentServiceTest {

    @Mock
    private EstablishmentRepository establishmentRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private EstablishmentScheduleService scheduleService;

    private EstablishmentService establishmentService;

    @BeforeEach
    void setUp() {
        establishmentService = new EstablishmentService(establishmentRepository, userRepository, scheduleService);
    }

    @Test
    @DisplayName("Should list enabled establishments ordered by name ascending with todayHours and weekly operatingHours")
    void shouldListEnabledEstablishments() {
        Establishment central = new Establishment(UUID.randomUUID(), "Comedor Central", "comedor central", true, false);
        Establishment norte = new Establishment(UUID.randomUUID(), "Comedor Norte", "comedor norte", true, true);
        List<Establishment> venues = List.of(central, norte);

        DailyOperatingHoursDto centralToday = new DailyOperatingHoursDto(DayOfWeek.THURSDAY, true, LocalTime.of(8, 0), LocalTime.of(16, 0));
        DailyOperatingHoursDto norteToday = new DailyOperatingHoursDto(DayOfWeek.THURSDAY, false, null, null);

        when(establishmentRepository.findByEnabledTrueOrderByNameAsc()).thenReturn(venues);
        when(scheduleService.buildSummarySnapshotsByEstablishmentIds(venues)).thenReturn(Map.of(
                central.getId(), new EstablishmentScheduleService.EstablishmentScheduleSnapshot(true, centralToday, List.of(centralToday)),
                norte.getId(), new EstablishmentScheduleService.EstablishmentScheduleSnapshot(false, norteToday, List.of(norteToday))
        ));

        List<EstablishmentSummaryDto> results = establishmentService.listEstablishments("   ");

        assertThat(results).hasSize(2);
        assertThat(results.get(0).name()).isEqualTo("Comedor Central");
        assertThat(results.get(0).open()).isTrue();
        assertThat(results.get(0).todayHours()).isEqualTo(centralToday);
        assertThat(results.get(0).operatingHours()).containsExactly(centralToday);
        assertThat(results.get(1).name()).isEqualTo("Comedor Norte");
        assertThat(results.get(1).open()).isFalse();
        assertThat(results.get(1).todayHours()).isEqualTo(norteToday);
    }

    @Test
    @DisplayName("Should search enabled establishments with normalized NFD query")
    void shouldSearchWithNormalizedQuery() {
        Establishment union = new Establishment(UUID.randomUUID(), "Comedor Unión", "comedor union", true, true);
        List<Establishment> venues = List.of(union);
        DailyOperatingHoursDto unionToday = new DailyOperatingHoursDto(DayOfWeek.THURSDAY, true, LocalTime.MIDNIGHT, LocalTime.of(23, 59));

        // "unión" normalizes to "union"
        when(establishmentRepository.searchEnabledByNormalizedName("union")).thenReturn(venues);
        when(scheduleService.buildSummarySnapshotsByEstablishmentIds(venues)).thenReturn(Map.of(
                union.getId(), new EstablishmentScheduleService.EstablishmentScheduleSnapshot(true, unionToday, List.of(unionToday))
        ));

        List<EstablishmentSummaryDto> results = establishmentService.listEstablishments("  UNIÓN  ");

        assertThat(results).hasSize(1);
        assertThat(results.get(0).name()).isEqualTo("Comedor Unión");
        assertThat(results.get(0).open()).isTrue();
        assertThat(results.get(0).todayHours()).isEqualTo(unionToday);
    }

    @Test
    @DisplayName("Should select enabled establishment and reflect dynamic open status and schedule snapshot")
    void shouldSelectActiveEstablishmentSuccessfully() {
        UUID userId = UUID.randomUUID();
        UUID venueId = UUID.randomUUID();
        User diner = new User(userId, "diner@mail.com", "hash", UserRole.DINER);
        Establishment venue = new Establishment(venueId, "Comedor Norte", "comedor norte", true, true);
        DailyOperatingHoursDto norteToday = new DailyOperatingHoursDto(DayOfWeek.THURSDAY, false, null, null);

        when(userRepository.findById(userId)).thenReturn(Optional.of(diner));
        when(establishmentRepository.findByIdAndEnabledTrue(venueId)).thenReturn(Optional.of(venue));
        when(scheduleService.buildSummarySnapshot(venue)).thenReturn(
                new EstablishmentScheduleService.EstablishmentScheduleSnapshot(false, norteToday, List.of(norteToday))
        );

        EstablishmentSummaryDto result = establishmentService.selectEstablishment(userId, venueId);

        assertThat(result).isNotNull();
        assertThat(result.id()).isEqualTo(venueId);
        assertThat(result.name()).isEqualTo("Comedor Norte");
        assertThat(result.open()).isFalse();
        assertThat(result.todayHours()).isEqualTo(norteToday);
        verify(scheduleService).buildSummarySnapshot(venue);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertThat(captor.getValue().getActiveEstablishmentId()).isEqualTo(venueId);
    }

    @Test
    @DisplayName("Should be idempotent when selecting the already-active establishment")
    void shouldBeIdempotentWhenSelectingSameEstablishment() {
        UUID userId = UUID.randomUUID();
        UUID venueId = UUID.randomUUID();
        User diner = new User(userId, "diner@mail.com", "hash", UserRole.DINER);
        diner.setActiveEstablishmentId(venueId);

        Establishment venue = new Establishment(venueId, "Comedor Norte", "comedor norte", true, false);

        when(userRepository.findById(userId)).thenReturn(Optional.of(diner));
        when(establishmentRepository.findByIdAndEnabledTrue(venueId)).thenReturn(Optional.of(venue));
        when(scheduleService.buildSummarySnapshot(venue)).thenReturn(
                new EstablishmentScheduleService.EstablishmentScheduleSnapshot(false, null, List.of())
        );

        EstablishmentSummaryDto result = establishmentService.selectEstablishment(userId, venueId);

        assertThat(result.id()).isEqualTo(venueId);
        verify(userRepository).save(diner);
    }

    @Test
    @DisplayName("Should throw 404 ESTABLISHMENT_UNAVAILABLE when establishment does not exist or is disabled")
    void shouldThrow404WhenEstablishmentUnavailable() {
        UUID userId = UUID.randomUUID();
        UUID venueId = UUID.randomUUID();
        User diner = new User(userId, "diner@mail.com", "hash", UserRole.DINER);

        when(userRepository.findById(userId)).thenReturn(Optional.of(diner));
        when(establishmentRepository.findByIdAndEnabledTrue(venueId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> establishmentService.selectEstablishment(userId, venueId))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> {
                    ApiException apiEx = (ApiException) ex;
                    assertThat(apiEx.getStatus()).isEqualTo(HttpStatus.NOT_FOUND);
                    assertThat(apiEx.getCode()).isEqualTo("ESTABLISHMENT_UNAVAILABLE");
                    assertThat(apiEx.getMessage()).isEqualTo("El establecimiento seleccionado no está disponible.");
                });

        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should throw 400 VALIDATION_ERROR when establishmentId is null")
    void shouldThrow400WhenEstablishmentIdNull() {
        UUID userId = UUID.randomUUID();

        assertThatThrownBy(() -> establishmentService.selectEstablishment(userId, null))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> {
                    ApiException apiEx = (ApiException) ex;
                    assertThat(apiEx.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(apiEx.getCode()).isEqualTo("VALIDATION_ERROR");
                });
    }

    @Test
    @DisplayName("Should clear activeEstablishmentId on user when clearing active establishment")
    void shouldClearActiveEstablishment() {
        UUID userId = UUID.randomUUID();
        User diner = new User(userId, "diner@mail.com", "hash", UserRole.DINER);
        diner.setActiveEstablishmentId(UUID.randomUUID());

        when(userRepository.findById(userId)).thenReturn(Optional.of(diner));

        establishmentService.clearActiveEstablishment(userId);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertThat(captor.getValue().getActiveEstablishmentId()).isNull();
    }

    @Test
    @DisplayName("Should be idempotent when clearing active establishment that is already null")
    void shouldBeIdempotentWhenClearingAlreadyNullEstablishment() {
        UUID userId = UUID.randomUUID();
        User diner = new User(userId, "diner@mail.com", "hash", UserRole.DINER);
        diner.setActiveEstablishmentId(null);

        when(userRepository.findById(userId)).thenReturn(Optional.of(diner));

        establishmentService.clearActiveEstablishment(userId);

        verify(userRepository).save(diner);
        assertThat(diner.getActiveEstablishmentId()).isNull();
    }

    @Test
    @DisplayName("Should throw 401 when clearing active establishment for unknown user")
    void shouldThrow401WhenClearingForUnknownUser() {
        UUID userId = UUID.randomUUID();
        when(userRepository.findById(userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> establishmentService.clearActiveEstablishment(userId))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> {
                    ApiException apiEx = (ApiException) ex;
                    assertThat(apiEx.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(apiEx.getCode()).isEqualTo("INVALID_CREDENTIALS");
                });

        verify(userRepository, never()).save(any());
    }
}
