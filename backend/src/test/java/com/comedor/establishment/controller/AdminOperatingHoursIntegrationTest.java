package com.comedor.establishment.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.dto.DailyOperatingHoursDto;
import com.comedor.establishment.dto.UpdateOperatingHoursRequest;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.model.EstablishmentOperatingHours;
import com.comedor.establishment.repository.EstablishmentOperatingHoursRepository;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.establishment.service.EstablishmentScheduleService;
import com.comedor.shared.exception.GlobalExceptionHandler;
import com.comedor.shared.security.JwtAuthenticationFilter;
import com.comedor.shared.security.JwtProperties;
import com.comedor.shared.security.JwtService;
import com.comedor.shared.security.SecurityConfig;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = AdminOperatingHoursController.class)
@Import({
        SecurityConfig.class,
        JwtService.class,
        JwtAuthenticationFilter.class,
        JwtProperties.class,
        GlobalExceptionHandler.class,
        EstablishmentScheduleService.class,
        AdminOperatingHoursIntegrationTest.FixedClockConfig.class
})
class AdminOperatingHoursIntegrationTest {

    @TestConfiguration
    static class FixedClockConfig {
        @Bean
        Clock clock() {
            // Thursday 2026-12-03T10:00:00-03:00 in Buenos Aires
            return Clock.fixed(Instant.parse("2026-12-03T13:00:00Z"), ZoneId.of("UTC"));
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private EstablishmentRepository establishmentRepository;

    @MockitoBean
    private EstablishmentOperatingHoursRepository operatingHoursRepository;

    private UUID estAId;
    private UUID estBId;
    private String adminAToken;
    private String chefAToken;
    private String counterAToken;
    private String dinerToken;

    @BeforeEach
    void setUp() {
        estAId = UUID.randomUUID();
        estBId = UUID.randomUUID();

        Establishment estA = new Establishment(estAId, "Comedor Alfa", "comedor alfa", "comedor-alfa", Establishment.DEFAULT_TIMEZONE, true, true);
        Establishment estB = new Establishment(estBId, "Comedor Beta", "comedor beta", "comedor-beta", Establishment.DEFAULT_TIMEZONE, true, true);

        when(establishmentRepository.findById(estAId)).thenReturn(Optional.of(estA));
        when(establishmentRepository.findById(estBId)).thenReturn(Optional.of(estB));
        when(operatingHoursRepository.findByEstablishmentId(estAId)).thenReturn(alwaysOpenHours(estAId));
        when(operatingHoursRepository.saveAll(anyList())).thenAnswer(invocation -> invocation.getArgument(0));

        adminAToken = mockUserAndToken("lucia.alfa@comedor-alfa.com", UserRole.ADMIN, estAId);
        chefAToken = mockUserAndToken("carlos.alfa@comedor-alfa.com", UserRole.CHEF, estAId);
        counterAToken = mockUserAndToken("ana.alfa@comedor-alfa.com", UserRole.COUNTER_MANAGER, estAId);
        dinerToken = mockUserAndToken("diner@mail.com", UserRole.DINER, null);
    }

    @Test
    @DisplayName("GET /api/v1/admin/establishment/operating-hours returns 200 for ADMIN scoped to caller establishmentId")
    void shouldGetOperatingHoursForAdmin() throws Exception {
        mockMvc.perform(get("/api/v1/admin/establishment/operating-hours")
                        .header("Authorization", "Bearer " + adminAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.establishmentId").value(estAId.toString()))
                .andExpect(jsonPath("$.establishmentName").value("Comedor Alfa"))
                .andExpect(jsonPath("$.timezone").value("America/Argentina/Buenos_Aires"))
                .andExpect(jsonPath("$.openNow").value(true))
                .andExpect(jsonPath("$.days.length()").value(7))
                .andExpect(jsonPath("$.days[0].dayOfWeek").value("MONDAY"))
                .andExpect(jsonPath("$.days[0].openTime").value("00:00"))
                .andExpect(jsonPath("$.days[6].dayOfWeek").value("SUNDAY"));

        verify(operatingHoursRepository).findByEstablishmentId(estAId);
    }

    @Test
    @DisplayName("PUT /api/v1/admin/establishment/operating-hours persists changes strictly for caller establishmentId")
    void shouldUpdateOperatingHoursScopedToCallerEstablishment() throws Exception {
        List<DailyOperatingHoursDto> allClosed = new ArrayList<>();
        for (DayOfWeek day : DayOfWeek.values()) {
            allClosed.add(new DailyOperatingHoursDto(day, false, null, null));
        }

        mockMvc.perform(put("/api/v1/admin/establishment/operating-hours")
                        .header("Authorization", "Bearer " + adminAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateOperatingHoursRequest(allClosed))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.establishmentId").value(estAId.toString()))
                .andExpect(jsonPath("$.openNow").value(false))
                .andExpect(jsonPath("$.days[0].open").value(false));

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<EstablishmentOperatingHours>> savedCaptor = ArgumentCaptor.forClass(List.class);
        verify(operatingHoursRepository).saveAll(savedCaptor.capture());
        assertThat(savedCaptor.getValue()).hasSize(7);
        assertThat(savedCaptor.getValue()).allSatisfy(entity -> {
            assertThat(entity.getEstablishmentId()).isEqualTo(estAId);
            assertThat(entity.isOpen()).isFalse();
        });
    }

    @Test
    @DisplayName("PUT returns 400 VALIDATION_ERROR on closeTime <= openTime, missing times, or missing days")
    void shouldRejectInvalidSchedulesWith400() throws Exception {
        mockMvc.perform(put("/api/v1/admin/establishment/operating-hours")
                        .header("Authorization", "Bearer " + adminAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "days": [
                                    { "dayOfWeek": "MONDAY", "open": true, "openTime": "16:00", "closeTime": "14:00" },
                                    { "dayOfWeek": "TUESDAY", "open": false, "openTime": null, "closeTime": null },
                                    { "dayOfWeek": "WEDNESDAY", "open": false, "openTime": null, "closeTime": null },
                                    { "dayOfWeek": "THURSDAY", "open": false, "openTime": null, "closeTime": null },
                                    { "dayOfWeek": "FRIDAY", "open": false, "openTime": null, "closeTime": null },
                                    { "dayOfWeek": "SATURDAY", "open": false, "openTime": null, "closeTime": null },
                                    { "dayOfWeek": "SUNDAY", "open": false, "openTime": null, "closeTime": null }
                                  ]
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors['days.MONDAY']").value("El horario de cierre debe ser posterior al horario de apertura."));

        mockMvc.perform(put("/api/v1/admin/establishment/operating-hours")
                        .header("Authorization", "Bearer " + adminAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "days": [
                                    { "dayOfWeek": "MONDAY", "open": true, "openTime": null, "closeTime": "14:00" },
                                    { "dayOfWeek": "TUESDAY", "open": false, "openTime": null, "closeTime": null },
                                    { "dayOfWeek": "WEDNESDAY", "open": false, "openTime": null, "closeTime": null },
                                    { "dayOfWeek": "THURSDAY", "open": false, "openTime": null, "closeTime": null },
                                    { "dayOfWeek": "FRIDAY", "open": false, "openTime": null, "closeTime": null },
                                    { "dayOfWeek": "SATURDAY", "open": false, "openTime": null, "closeTime": null },
                                    { "dayOfWeek": "SUNDAY", "open": false, "openTime": null, "closeTime": null }
                                  ]
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors['days.MONDAY']").value("Indica horario de apertura y cierre para cada día abierto."));

        mockMvc.perform(put("/api/v1/admin/establishment/operating-hours")
                        .header("Authorization", "Bearer " + adminAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "days": [
                                    { "dayOfWeek": "MONDAY", "open": false, "openTime": null, "closeTime": null }
                                  ]
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.message").value("Debes configurar los 7 días de la semana."));
    }

    @Test
    @DisplayName("Denies CHEF, COUNTER_MANAGER, DINER with 403 and unauthenticated requests with 401")
    void shouldEnforceAdminRbac() throws Exception {
        mockMvc.perform(get("/api/v1/admin/establishment/operating-hours"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/admin/establishment/operating-hours")
                        .header("Authorization", "Bearer " + chefAToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/admin/establishment/operating-hours")
                        .header("Authorization", "Bearer " + counterAToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/admin/establishment/operating-hours")
                        .header("Authorization", "Bearer " + dinerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/v1/admin/establishment/operating-hours")
                        .header("Authorization", "Bearer " + chefAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"days\":[]}"))
                .andExpect(status().isForbidden());
    }

    private List<EstablishmentOperatingHours> alwaysOpenHours(UUID establishmentId) {
        List<EstablishmentOperatingHours> rows = new ArrayList<>();
        for (DayOfWeek day : DayOfWeek.values()) {
            rows.add(new EstablishmentOperatingHours(
                    UUID.randomUUID(),
                    establishmentId,
                    day,
                    true,
                    LocalTime.MIDNIGHT,
                    LocalTime.of(23, 59, 59)
            ));
        }
        return rows;
    }

    private String mockUserAndToken(String email, UserRole role, UUID establishmentId) {
        UUID userId = UUID.randomUUID();
        User user = new User(userId, email, "$2a$10$hash", role);
        user.setActive(true);
        user.setEstablishmentId(establishmentId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        return role == UserRole.DINER
                ? jwtService.generateToken(userId, email, role)
                : jwtService.generateToken(userId, email, role, establishmentId);
    }
}
