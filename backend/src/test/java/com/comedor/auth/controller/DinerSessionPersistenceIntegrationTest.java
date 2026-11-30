package com.comedor.auth.controller;

import com.comedor.auth.dto.DinerProfileDto;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.service.DinerAuthService;
import com.comedor.establishment.dto.EstablishmentSummaryDto;
import com.comedor.shared.exception.ApiException;
import com.comedor.shared.exception.GlobalExceptionHandler;
import com.comedor.shared.security.AuthenticatedUser;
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
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class DinerSessionPersistenceIntegrationTest {

    private MockMvc mockMvc;

    @Mock
    private DinerAuthService dinerAuthService;

    @InjectMocks
    private DinerAuthController dinerAuthController;

    private final UUID authenticatedUserId = UUID.fromString("11111111-1111-1111-1111-111111111111");

    @BeforeEach
    void setUp() {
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
                .standaloneSetup(dinerAuthController)
                .setCustomArgumentResolvers(authPrincipalResolver)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    @DisplayName("GET /api/v1/diner/me returns 200 OK and DinerProfileDto with active establishment")
    void shouldReturnCurrentDinerProfileWithEstablishment() throws Exception {
        UUID venueId = UUID.randomUUID();
        EstablishmentSummaryDto venue = new EstablishmentSummaryDto(venueId, "Comedor Central", true);
        DinerProfileDto profile = new DinerProfileDto(authenticatedUserId, "diner@mail.com", UserRole.DINER, venue, false);

        when(dinerAuthService.getCurrentDiner(eq(authenticatedUserId))).thenReturn(profile);

        mockMvc.perform(get("/api/v1/diner/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(authenticatedUserId.toString()))
                .andExpect(jsonPath("$.email").value("diner@mail.com"))
                .andExpect(jsonPath("$.role").value("DINER"))
                .andExpect(jsonPath("$.activeEstablishment.name").value("Comedor Central"))
                .andExpect(jsonPath("$.activeEstablishment.open").value(true))
                .andExpect(jsonPath("$.staleEstablishmentCleared").value(false));
    }

    @Test
    @DisplayName("GET /api/v1/diner/me returns staleEstablishmentCleared: true when active venue was deactivated")
    void shouldReturnStaleEstablishmentClearedWhenVenueDisabled() throws Exception {
        DinerProfileDto profile = new DinerProfileDto(authenticatedUserId, "diner@mail.com", UserRole.DINER, null, true);

        when(dinerAuthService.getCurrentDiner(eq(authenticatedUserId))).thenReturn(profile);

        mockMvc.perform(get("/api/v1/diner/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activeEstablishment").doesNotExist())
                .andExpect(jsonPath("$.staleEstablishmentCleared").value(true));
    }

    @Test
    @DisplayName("GET /api/v1/diner/me returns 401 when account is suspended or deleted mid-session")
    void shouldReturn401WhenAccountSuspended() throws Exception {
        when(dinerAuthService.getCurrentDiner(eq(authenticatedUserId)))
                .thenThrow(new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Credenciales inválidas."));

        mockMvc.perform(get("/api/v1/diner/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                .andExpect(jsonPath("$.message").value("Credenciales inválidas."));
    }
}
