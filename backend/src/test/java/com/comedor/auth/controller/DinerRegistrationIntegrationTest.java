package com.comedor.auth.controller;

import com.comedor.auth.dto.AuthResponseDto;
import com.comedor.auth.dto.DinerProfileDto;
import com.comedor.auth.dto.DinerRegisterRequest;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.service.DinerAuthService;
import com.comedor.shared.exception.ApiException;
import com.comedor.shared.exception.GlobalExceptionHandler;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class DinerRegistrationIntegrationTest {

    private MockMvc mockMvc;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Mock
    private DinerAuthService dinerAuthService;

    @InjectMocks
    private DinerAuthController dinerAuthController;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders
                .standaloneSetup(dinerAuthController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    @DisplayName("POST /api/v1/diner/auth/register returns 201 Created and AuthResponseDto")
    void shouldRegisterDinerSuccessfully() throws Exception {
        UUID userId = UUID.randomUUID();
        Instant now = Instant.now();
        DinerProfileDto profile = new DinerProfileDto(userId, "maria.lopez@mail.com", UserRole.DINER, null, false);
        AuthResponseDto response = new AuthResponseDto("jwt.token.here", "Bearer", now.plusSeconds(86400), profile);

        when(dinerAuthService.register(any(DinerRegisterRequest.class))).thenReturn(response);

        DinerRegisterRequest request = new DinerRegisterRequest("Maria.Lopez@Mail.com", "Comida2026", "Comida2026");

        mockMvc.perform(post("/api/v1/diner/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").value("jwt.token.here"))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.diner.email").value("maria.lopez@mail.com"))
                .andExpect(jsonPath("$.diner.role").value("DINER"))
                .andExpect(jsonPath("$.diner.staleEstablishmentCleared").value(false));
    }

    @Test
    @DisplayName("POST /api/v1/diner/auth/register returns 400 with fieldErrors when validation fails")
    void shouldReturn400WhenValidationFails() throws Exception {
        when(dinerAuthService.register(any(DinerRegisterRequest.class)))
                .thenThrow(new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Por favor revisa los datos ingresados.", Map.of(
                        "email", "Ingresa un correo electrónico válido.",
                        "password", "La contraseña debe tener al menos 8 caracteres, una letra y un número."
                )));

        DinerRegisterRequest request = new DinerRegisterRequest("bad-email", "short", "short");

        mockMvc.perform(post("/api/v1/diner/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.message").value("Por favor revisa los datos ingresados."))
                .andExpect(jsonPath("$.fieldErrors.email").value("Ingresa un correo electrónico válido."))
                .andExpect(jsonPath("$.fieldErrors.password").value("La contraseña debe tener al menos 8 caracteres, una letra y un número."));
    }

    @Test
    @DisplayName("POST /api/v1/diner/auth/register returns 409 Conflict when email already registered")
    void shouldReturn409WhenEmailAlreadyExists() throws Exception {
        when(dinerAuthService.register(any(DinerRegisterRequest.class)))
                .thenThrow(new ApiException(HttpStatus.CONFLICT, "EMAIL_ALREADY_EXISTS", "Este correo electrónico ya está registrado."));

        DinerRegisterRequest request = new DinerRegisterRequest("maria.lopez@mail.com", "Comida2026", "Comida2026");

        mockMvc.perform(post("/api/v1/diner/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_EXISTS"))
                .andExpect(jsonPath("$.message").value("Este correo electrónico ya está registrado."));
    }

    @Test
    @DisplayName("POST /api/v1/diner/auth/register handles concurrent uk_users_email DataIntegrityViolationException mapping to 409")
    void shouldHandleConcurrentDataIntegrityViolationAs409() throws Exception {
        when(dinerAuthService.register(any(DinerRegisterRequest.class)))
                .thenThrow(new DataIntegrityViolationException("duplicate key value violates unique constraint \"uk_users_email\""));

        DinerRegisterRequest request = new DinerRegisterRequest("maria.lopez@mail.com", "Comida2026", "Comida2026");

        mockMvc.perform(post("/api/v1/diner/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_EXISTS"))
                .andExpect(jsonPath("$.message").value("Este correo electrónico ya está registrado."));
    }
}
