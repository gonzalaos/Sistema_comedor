package com.comedor.auth.service;

import com.comedor.auth.dto.AuthResponseDto;
import com.comedor.auth.dto.DinerRegisterRequest;
import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.service.EstablishmentScheduleService;
import com.comedor.shared.exception.ApiException;
import com.comedor.shared.security.JwtService;
import java.util.Date;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DinerRegistrationServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private com.comedor.establishment.repository.EstablishmentRepository establishmentRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @Mock
    private PasswordPolicy passwordPolicy;

    @Mock
    private EstablishmentScheduleService scheduleService;

    private DinerAuthService dinerAuthService;

    @BeforeEach
    void setUp() {
        dinerAuthService = new DinerAuthService(
                userRepository,
                establishmentRepository,
                scheduleService,
                passwordEncoder,
                jwtService,
                passwordPolicy
        );
    }

    @Test
    @DisplayName("Should successfully register diner with normalized email and return immediate session")
    void shouldRegisterDinerSuccessfully() {
        DinerRegisterRequest request = new DinerRegisterRequest("  Maria.Lopez@Mail.COM  ", "Comida2026", "Comida2026");

        when(passwordPolicy.validate("Comida2026", "Comida2026")).thenReturn(Map.of());
        when(userRepository.existsByEmail("maria.lopez@mail.com")).thenReturn(false);
        when(passwordEncoder.encode("Comida2026")).thenReturn("$2a$10$hashedPassword");

        Date fixedExpiry = new Date(System.currentTimeMillis() + 86400000L);
        when(jwtService.generateToken(any(UUID.class), eq("maria.lopez@mail.com"), eq(UserRole.DINER))).thenReturn("mock.jwt.token");
        when(jwtService.extractExpiration("mock.jwt.token")).thenReturn(fixedExpiry);

        AuthResponseDto response = dinerAuthService.register(request);

        assertThat(response).isNotNull();
        assertThat(response.accessToken()).isEqualTo("mock.jwt.token");
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.expiresAt()).isEqualTo(fixedExpiry.toInstant());
        assertThat(response.diner().email()).isEqualTo("maria.lopez@mail.com");
        assertThat(response.diner().role()).isEqualTo(UserRole.DINER);
        assertThat(response.diner().activeEstablishment()).isNull();
        assertThat(response.diner().staleEstablishmentCleared()).isFalse();

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        User savedUser = userCaptor.getValue();
        assertThat(savedUser.getEmail()).isEqualTo("maria.lopez@mail.com");
        assertThat(savedUser.getPasswordHash()).isEqualTo("$2a$10$hashedPassword");
        assertThat(savedUser.getRole()).isEqualTo(UserRole.DINER);
        assertThat(savedUser.isActive()).isTrue();
        assertThat(savedUser.getDeletedAt()).isNull();
        assertThat(savedUser.getActiveEstablishmentId()).isNull();
    }

    @Test
    @DisplayName("Should throw 400 VALIDATION_ERROR when email is null or blank")
    void shouldThrowWhenEmailIsBlank() {
        DinerRegisterRequest request = new DinerRegisterRequest("   ", "Comida2026", "Comida2026");

        assertThatThrownBy(() -> dinerAuthService.register(request))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> {
                    ApiException apiEx = (ApiException) ex;
                    assertThat(apiEx.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(apiEx.getCode()).isEqualTo("VALIDATION_ERROR");
                    assertThat(apiEx.getFieldErrors()).containsEntry("email", "El correo electrónico es obligatorio.");
                });
    }

    @Test
    @DisplayName("Should throw 400 VALIDATION_ERROR when email has invalid syntax or exceeds 254 chars")
    void shouldThrowWhenEmailIsInvalid() {
        DinerRegisterRequest request = new DinerRegisterRequest("invalid-email-format", "Comida2026", "Comida2026");

        assertThatThrownBy(() -> dinerAuthService.register(request))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> {
                    ApiException apiEx = (ApiException) ex;
                    assertThat(apiEx.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(apiEx.getCode()).isEqualTo("VALIDATION_ERROR");
                    assertThat(apiEx.getFieldErrors()).containsEntry("email", "Ingresa un correo electrónico válido.");
                });
    }

    @Test
    @DisplayName("Should throw 400 VALIDATION_ERROR when password policy fails")
    void shouldThrowWhenPasswordPolicyFails() {
        DinerRegisterRequest request = new DinerRegisterRequest("valid@mail.com", "weak", "diff");
        when(passwordPolicy.validate("weak", "diff")).thenReturn(Map.of(
                "password", "La contraseña debe tener al menos 8 caracteres, una letra y un número.",
                "confirmPassword", "Las contraseñas no coinciden."
        ));

        assertThatThrownBy(() -> dinerAuthService.register(request))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> {
                    ApiException apiEx = (ApiException) ex;
                    assertThat(apiEx.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(apiEx.getCode()).isEqualTo("VALIDATION_ERROR");
                    assertThat(apiEx.getFieldErrors()).containsKeys("password", "confirmPassword");
                });
    }

    @Test
    @DisplayName("Should throw 409 EMAIL_ALREADY_EXISTS when normalized email already exists")
    void shouldThrow409WhenEmailAlreadyExists() {
        DinerRegisterRequest request = new DinerRegisterRequest("Maria.Lopez@Mail.com", "Comida2026", "Comida2026");
        when(passwordPolicy.validate("Comida2026", "Comida2026")).thenReturn(Map.of());
        when(userRepository.existsByEmail("maria.lopez@mail.com")).thenReturn(true);

        assertThatThrownBy(() -> dinerAuthService.register(request))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> {
                    ApiException apiEx = (ApiException) ex;
                    assertThat(apiEx.getStatus()).isEqualTo(HttpStatus.CONFLICT);
                    assertThat(apiEx.getCode()).isEqualTo("EMAIL_ALREADY_EXISTS");
                    assertThat(apiEx.getMessage()).isEqualTo("Este correo electrónico ya está registrado.");
                });
    }
}
