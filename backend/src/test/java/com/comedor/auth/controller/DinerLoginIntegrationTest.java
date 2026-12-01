package com.comedor.auth.controller;

import com.comedor.auth.dto.AuthResponseDto;
import com.comedor.auth.dto.DinerLoginRequest;
import com.comedor.auth.dto.DinerProfileDto;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.service.DinerAuthService;
import com.comedor.establishment.dto.EstablishmentSummaryDto;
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
class DinerLoginIntegrationTest {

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
    @DisplayName("POST /api/v1/diner/auth/login returns 200 OK and AuthResponseDto when credentials valid")
    void shouldLoginSuccessfully() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID venueId = UUID.randomUUID();
        Instant now = Instant.now();
        EstablishmentSummaryDto venue = new EstablishmentSummaryDto(venueId, "Comedor Central", true);
        DinerProfileDto profile = new DinerProfileDto(userId, "diner@mail.com", UserRole.DINER, venue, false);
        AuthResponseDto response = new AuthResponseDto("jwt.auth.token", "Bearer", now.plusSeconds(86400), profile);

        when(dinerAuthService.login(any(DinerLoginRequest.class))).thenReturn(response);

        DinerLoginRequest request = new DinerLoginRequest("diner@mail.com", "Comida2026");

        mockMvc.perform(post("/api/v1/diner/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").value("jwt.auth.token"))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.diner.email").value("diner@mail.com"))
                .andExpect(jsonPath("$.diner.role").value("DINER"))
                .andExpect(jsonPath("$.diner.activeEstablishment.name").value("Comedor Central"))
                .andExpect(jsonPath("$.diner.activeEstablishment.open").value(true))
                .andExpect(jsonPath("$.diner.staleEstablishmentCleared").value(false));
    }

    @Test
    @DisplayName("POST /api/v1/diner/auth/login returns 400 when email or password blank")
    void shouldReturn400WhenFieldsBlank() throws Exception {
        when(dinerAuthService.login(any(DinerLoginRequest.class)))
                .thenThrow(new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Por favor revisa los datos ingresados.", Map.of(
                        "email", "El correo electrónico es obligatorio.",
                        "password", "La contraseña es obligatoria."
                )));

        DinerLoginRequest request = new DinerLoginRequest("", "");

        mockMvc.perform(post("/api/v1/diner/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.email").value("El correo electrónico es obligatorio."))
                .andExpect(jsonPath("$.fieldErrors.password").value("La contraseña es obligatoria."));
    }

    @Test
    @DisplayName("POST /api/v1/diner/auth/login returns uniform 401 INVALID_CREDENTIALS")
    void shouldReturnUniform401WhenInvalidCredentials() throws Exception {
        when(dinerAuthService.login(any(DinerLoginRequest.class)))
                .thenThrow(new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Credenciales inválidas."));

        DinerLoginRequest request = new DinerLoginRequest("wrong@mail.com", "WrongPass");

        mockMvc.perform(post("/api/v1/diner/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                .andExpect(jsonPath("$.message").value("Credenciales inválidas."));
    }
}
