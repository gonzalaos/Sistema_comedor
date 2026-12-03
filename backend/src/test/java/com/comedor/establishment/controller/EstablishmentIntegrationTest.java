package com.comedor.establishment.controller;

import com.comedor.auth.model.UserRole;
import com.comedor.establishment.dto.DailyOperatingHoursDto;
import com.comedor.establishment.dto.EstablishmentSummaryDto;
import com.comedor.establishment.dto.SelectEstablishmentRequest;
import com.comedor.establishment.service.EstablishmentService;
import com.comedor.shared.exception.ApiException;
import com.comedor.shared.exception.GlobalExceptionHandler;
import com.comedor.shared.security.AuthenticatedUser;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.MethodParameter;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class EstablishmentIntegrationTest {

    private MockMvc mockMvc;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Mock
    private EstablishmentService establishmentService;

    @InjectMocks
    private EstablishmentController establishmentController;

    private final UUID authenticatedUserId = UUID.fromString("11111111-1111-1111-1111-111111111111");

    @BeforeEach
    void setUp() {
        // Resolver that injects a mocked AuthenticatedUser principal
        HandlerMethodArgumentResolver authPrincipalResolver = new HandlerMethodArgumentResolver() {
            @Override
            public boolean supportsParameter(MethodParameter parameter) {
                return parameter.hasParameterAnnotation(AuthenticationPrincipal.class)
                        && parameter.getParameterType().equals(AuthenticatedUser.class);
            }

            @Override
            public Object resolveArgument(MethodParameter parameter, ModelAndViewContainer mavContainer,
                                          NativeWebRequest webRequest, WebDataBinderFactory binderFactory) {
                return new AuthenticatedUser(authenticatedUserId, "diner@mail.com", UserRole.DINER);
            }
        };

        mockMvc = MockMvcBuilders
                .standaloneSetup(establishmentController)
                .setCustomArgumentResolvers(authPrincipalResolver)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    @DisplayName("GET /api/v1/establishments returns 200 OK and list of establishments")
    void shouldListEstablishments() throws Exception {
        UUID centralId = UUID.randomUUID();
        UUID norteId = UUID.randomUUID();
        DailyOperatingHoursDto centralToday = new DailyOperatingHoursDto(DayOfWeek.THURSDAY, true, LocalTime.of(8, 0), LocalTime.of(16, 0));
        DailyOperatingHoursDto norteToday = new DailyOperatingHoursDto(DayOfWeek.THURSDAY, false, null, null);
        when(establishmentService.listEstablishments(null)).thenReturn(List.of(
                new EstablishmentSummaryDto(centralId, "Comedor Central", true, centralToday, List.of(centralToday)),
                new EstablishmentSummaryDto(norteId, "Comedor Norte", false, norteToday, List.of(norteToday))
        ));

        mockMvc.perform(get("/api/v1/establishments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].name").value("Comedor Central"))
                .andExpect(jsonPath("$[0].open").value(true))
                .andExpect(jsonPath("$[0].todayHours.openTime").value("08:00"))
                .andExpect(jsonPath("$[0].todayHours.closeTime").value("16:00"))
                .andExpect(jsonPath("$[0].operatingHours.length()").value(1))
                .andExpect(jsonPath("$[1].name").value("Comedor Norte"))
                .andExpect(jsonPath("$[1].open").value(false))
                .andExpect(jsonPath("$[1].todayHours.open").value(false));
    }

    @Test
    @DisplayName("GET /api/v1/establishments?q=norte forwards query parameter to service")
    void shouldForwardQueryParameter() throws Exception {
        UUID norteId = UUID.randomUUID();
        when(establishmentService.listEstablishments("norte")).thenReturn(List.of(
                new EstablishmentSummaryDto(norteId, "Comedor Norte", false)
        ));

        mockMvc.perform(get("/api/v1/establishments").param("q", "norte"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("Comedor Norte"));
    }

    @Test
    @DisplayName("PUT /api/v1/diner/active-establishment returns 200 OK and updated venue")
    void shouldSelectActiveEstablishment() throws Exception {
        UUID venueId = UUID.randomUUID();
        when(establishmentService.selectEstablishment(eq(authenticatedUserId), eq(venueId)))
                .thenReturn(new EstablishmentSummaryDto(venueId, "Comedor Central", true));

        SelectEstablishmentRequest request = new SelectEstablishmentRequest(venueId);

        mockMvc.perform(put("/api/v1/diner/active-establishment")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(venueId.toString()))
                .andExpect(jsonPath("$.name").value("Comedor Central"))
                .andExpect(jsonPath("$.open").value(true));
    }

    @Test
    @DisplayName("PUT /api/v1/diner/active-establishment returns 404 ESTABLISHMENT_UNAVAILABLE when venue disabled/not found")
    void shouldReturn404WhenVenueUnavailable() throws Exception {
        UUID venueId = UUID.randomUUID();
        when(establishmentService.selectEstablishment(eq(authenticatedUserId), eq(venueId)))
                .thenThrow(new ApiException(HttpStatus.NOT_FOUND, "ESTABLISHMENT_UNAVAILABLE", "El establecimiento seleccionado no está disponible."));

        SelectEstablishmentRequest request = new SelectEstablishmentRequest(venueId);

        mockMvc.perform(put("/api/v1/diner/active-establishment")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("ESTABLISHMENT_UNAVAILABLE"))
                .andExpect(jsonPath("$.message").value("El establecimiento seleccionado no está disponible."));
    }

    @Test
    @DisplayName("DELETE /api/v1/diner/active-establishment returns 204 No Content and clears selection")
    void shouldClearActiveEstablishment() throws Exception {
        mockMvc.perform(delete("/api/v1/diner/active-establishment"))
                .andExpect(status().isNoContent());

        verify(establishmentService).clearActiveEstablishment(authenticatedUserId);
    }
}
