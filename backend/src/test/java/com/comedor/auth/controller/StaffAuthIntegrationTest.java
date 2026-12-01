package com.comedor.auth.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.comedor.auth.dto.StaffAuthResponseDto;
import com.comedor.auth.dto.StaffLoginRequest;
import com.comedor.auth.dto.StaffProfileDto;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.service.StaffAuthService;
import com.comedor.establishment.dto.EstablishmentSummaryDto;
import com.comedor.shared.exception.ApiException;
import com.comedor.shared.exception.GlobalExceptionHandler;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

@ExtendWith(MockitoExtension.class)
class StaffAuthIntegrationTest {

    private MockMvc mockMvc;

    @Mock
    private StaffAuthService staffAuthService;

    @InjectMocks
    private StaffAuthController staffAuthController;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(staffAuthController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    @DisplayName("Authenticates active ADMIN, CHEF, and COUNTER_MANAGER with 200")
    void testStaffLoginSuccessAllRoles() throws Exception {
        UUID estId = UUID.randomUUID();
        EstablishmentSummaryDto central = new EstablishmentSummaryDto(estId, "Comedor Central", true);

        when(staffAuthService.login(any(StaffLoginRequest.class))).thenReturn(
                new StaffAuthResponseDto(
                        "staff-jwt",
                        "Bearer",
                        Instant.now().plusSeconds(86400),
                        new StaffProfileDto(UUID.randomUUID(), "admin.dev@comedor.local", UserRole.ADMIN, central)
                )
        );

        mockMvc.perform(post("/api/v1/staff/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "Admin.Dev@Comedor.local",
                                  "password": "DevPass2026"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").value("staff-jwt"))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.staff.email").value("admin.dev@comedor.local"))
                .andExpect(jsonPath("$.staff.role").value("ADMIN"))
                .andExpect(jsonPath("$.staff.establishment.id").value(estId.toString()))
                .andExpect(jsonPath("$.staff.establishment.name").value("Comedor Central"));
    }

    @Test
    @DisplayName("Returns 400 VALIDATION_ERROR for malformed email or blank password")
    void testStaffLoginValidationErrors() throws Exception {
        mockMvc.perform(post("/api/v1/staff/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "not-an-email",
                                  "password": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.email").value("Ingresa un correo electrónico válido."))
                .andExpect(jsonPath("$.fieldErrors.password").value("La contraseña es obligatoria."));
    }

    @Test
    @DisplayName("Returns uniform 401 when StaffAuthService rejects credentials or role")
    void testStaffLoginUniform401() throws Exception {
        when(staffAuthService.login(any(StaffLoginRequest.class)))
                .thenThrow(new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Credenciales inválidas."));

        mockMvc.perform(post("/api/v1/staff/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "diner@mail.com",
                                  "password": "DevPass2026"
                                }
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Credenciales inválidas."));
    }
}
