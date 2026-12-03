package com.comedor.auth.service;

import com.comedor.auth.dto.AuthResponseDto;
import com.comedor.auth.dto.DinerLoginRequest;
import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.establishment.service.EstablishmentScheduleService;
import com.comedor.shared.exception.ApiException;
import com.comedor.shared.security.JwtService;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DinerLoginServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private EstablishmentRepository establishmentRepository;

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
    @DisplayName("Should sign in DINER with no active establishment")
    void shouldSignInDinerWithoutVenue() {
        UUID userId = UUID.randomUUID();
        User dinerUser = new User(userId, "diner@mail.com", "$2a$10$hashed", UserRole.DINER);

        when(userRepository.findByEmail("diner@mail.com")).thenReturn(Optional.of(dinerUser));
        when(passwordEncoder.matches("Comida2026", "$2a$10$hashed")).thenReturn(true);

        Date expiry = new Date(System.currentTimeMillis() + 86400000L);
        when(jwtService.generateToken(userId, "diner@mail.com", UserRole.DINER)).thenReturn("jwt.token");
        when(jwtService.extractExpiration("jwt.token")).thenReturn(expiry);

        DinerLoginRequest request = new DinerLoginRequest("  DINER@mail.COM  ", "Comida2026");
        AuthResponseDto response = dinerAuthService.login(request);

        assertThat(response).isNotNull();
        assertThat(response.accessToken()).isEqualTo("jwt.token");
        assertThat(response.diner().email()).isEqualTo("diner@mail.com");
        assertThat(response.diner().activeEstablishment()).isNull();
        assertThat(response.diner().staleEstablishmentCleared()).isFalse();
    }

    @Test
    @DisplayName("Should sign in DINER with active establishment that is enabled")
    void shouldSignInDinerWithActiveEnabledVenue() {
        UUID userId = UUID.randomUUID();
        UUID venueId = UUID.randomUUID();
        User dinerUser = new User(userId, "diner@mail.com", "$2a$10$hashed", UserRole.DINER);
        dinerUser.setActiveEstablishmentId(venueId);

        Establishment establishment = new Establishment(venueId, "Comedor Central", "comedor central", true, false);

        when(userRepository.findByEmail("diner@mail.com")).thenReturn(Optional.of(dinerUser));
        when(passwordEncoder.matches("Comida2026", "$2a$10$hashed")).thenReturn(true);
        when(establishmentRepository.findById(venueId)).thenReturn(Optional.of(establishment));
        when(scheduleService.isOpenNow(establishment)).thenReturn(true);

        Date expiry = new Date(System.currentTimeMillis() + 86400000L);
        when(jwtService.generateToken(userId, "diner@mail.com", UserRole.DINER)).thenReturn("jwt.token");
        when(jwtService.extractExpiration("jwt.token")).thenReturn(expiry);

        DinerLoginRequest request = new DinerLoginRequest("diner@mail.com", "Comida2026");
        AuthResponseDto response = dinerAuthService.login(request);

        assertThat(response).isNotNull();
        assertThat(response.diner().activeEstablishment()).isNotNull();
        assertThat(response.diner().activeEstablishment().id()).isEqualTo(venueId);
        assertThat(response.diner().activeEstablishment().name()).isEqualTo("Comedor Central");
        assertThat(response.diner().activeEstablishment().open()).isTrue();
        assertThat(response.diner().staleEstablishmentCleared()).isFalse();
        verify(scheduleService).isOpenNow(establishment);
    }

    @Test
    @DisplayName("Should evaluate active establishment open status dynamically in getCurrentDiner")
    void shouldEvaluateActiveVenueDynamicallyInCurrentDiner() {
        UUID userId = UUID.randomUUID();
        UUID venueId = UUID.randomUUID();
        User dinerUser = new User(userId, "diner@mail.com", "$2a$10$hashed", UserRole.DINER);
        dinerUser.setActiveEstablishmentId(venueId);
        Establishment establishment = new Establishment(venueId, "Comedor Norte", "comedor norte", true, true);

        when(userRepository.findById(userId)).thenReturn(Optional.of(dinerUser));
        when(establishmentRepository.findById(venueId)).thenReturn(Optional.of(establishment));
        when(scheduleService.isOpenNow(establishment)).thenReturn(false);

        var profile = dinerAuthService.getCurrentDiner(userId);

        assertThat(profile.activeEstablishment()).isNotNull();
        assertThat(profile.activeEstablishment().open()).isFalse();
        verify(scheduleService).isOpenNow(establishment);
    }

    @Test
    @DisplayName("Should clear active establishment and flag staleEstablishmentCleared when venue is disabled")
    void shouldClearActiveVenueWhenVenueIsDisabled() {
        UUID userId = UUID.randomUUID();
        UUID venueId = UUID.randomUUID();
        User dinerUser = new User(userId, "diner@mail.com", "$2a$10$hashed", UserRole.DINER);
        dinerUser.setActiveEstablishmentId(venueId);

        Establishment disabledEstablishment = new Establishment(venueId, "Comedor Deshabilitado", "comedor deshabilitado", false, true);

        when(userRepository.findByEmail("diner@mail.com")).thenReturn(Optional.of(dinerUser));
        when(passwordEncoder.matches("Comida2026", "$2a$10$hashed")).thenReturn(true);
        when(establishmentRepository.findById(venueId)).thenReturn(Optional.of(disabledEstablishment));

        Date expiry = new Date(System.currentTimeMillis() + 86400000L);
        when(jwtService.generateToken(userId, "diner@mail.com", UserRole.DINER)).thenReturn("jwt.token");
        when(jwtService.extractExpiration("jwt.token")).thenReturn(expiry);

        DinerLoginRequest request = new DinerLoginRequest("diner@mail.com", "Comida2026");
        AuthResponseDto response = dinerAuthService.login(request);

        assertThat(response).isNotNull();
        assertThat(response.diner().activeEstablishment()).isNull();
        assertThat(response.diner().staleEstablishmentCleared()).isTrue();
        assertThat(dinerUser.getActiveEstablishmentId()).isNull();
        verify(userRepository).save(dinerUser);
    }

    @Test
    @DisplayName("Should throw 400 VALIDATION_ERROR when email or password is blank")
    void shouldThrow400WhenCredentialsBlank() {
        DinerLoginRequest request = new DinerLoginRequest("   ", "");

        assertThatThrownBy(() -> dinerAuthService.login(request))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> {
                    ApiException apiEx = (ApiException) ex;
                    assertThat(apiEx.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(apiEx.getCode()).isEqualTo("VALIDATION_ERROR");
                    assertThat(apiEx.getFieldErrors()).containsKeys("email", "password");
                });
    }

    @Test
    @DisplayName("Should throw uniform 401 when email is not found")
    void shouldThrow401WhenEmailNotFound() {
        when(userRepository.findByEmail("unknown@mail.com")).thenReturn(Optional.empty());

        DinerLoginRequest request = new DinerLoginRequest("unknown@mail.com", "Comida2026");

        assertThatThrownBy(() -> dinerAuthService.login(request))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> {
                    ApiException apiEx = (ApiException) ex;
                    assertThat(apiEx.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(apiEx.getCode()).isEqualTo("INVALID_CREDENTIALS");
                    assertThat(apiEx.getMessage()).isEqualTo("Credenciales inválidas.");
                });
    }

    @Test
    @DisplayName("Should throw uniform 401 when password does not match")
    void shouldThrow401WhenPasswordMismatch() {
        UUID userId = UUID.randomUUID();
        User dinerUser = new User(userId, "diner@mail.com", "$2a$10$hashed", UserRole.DINER);

        when(userRepository.findByEmail("diner@mail.com")).thenReturn(Optional.of(dinerUser));
        when(passwordEncoder.matches("WrongPass", "$2a$10$hashed")).thenReturn(false);

        DinerLoginRequest request = new DinerLoginRequest("diner@mail.com", "WrongPass");

        assertThatThrownBy(() -> dinerAuthService.login(request))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> {
                    ApiException apiEx = (ApiException) ex;
                    assertThat(apiEx.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(apiEx.getCode()).isEqualTo("INVALID_CREDENTIALS");
                    assertThat(apiEx.getMessage()).isEqualTo("Credenciales inválidas.");
                });
    }

    @Test
    @DisplayName("Should throw uniform 401 when user is inactive or deleted")
    void shouldThrow401WhenUserInactiveOrDeleted() {
        UUID userId = UUID.randomUUID();
        User inactiveUser = new User(userId, "diner@mail.com", "$2a$10$hashed", UserRole.DINER);
        inactiveUser.setActive(false);

        when(userRepository.findByEmail("diner@mail.com")).thenReturn(Optional.of(inactiveUser));

        DinerLoginRequest request = new DinerLoginRequest("diner@mail.com", "Comida2026");

        assertThatThrownBy(() -> dinerAuthService.login(request))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> {
                    ApiException apiEx = (ApiException) ex;
                    assertThat(apiEx.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(apiEx.getCode()).isEqualTo("INVALID_CREDENTIALS");
                    assertThat(apiEx.getMessage()).isEqualTo("Credenciales inválidas.");
                });
    }

    @ParameterizedTest
    @EnumSource(value = UserRole.class, names = {"CHEF", "COUNTER_MANAGER", "ADMIN"})
    @DisplayName("Should throw uniform 401 for Staff roles attempting diner login")
    void shouldThrow401ForStaffRoles(UserRole staffRole) {
        UUID userId = UUID.randomUUID();
        User staffUser = new User(userId, "staff@mail.com", "$2a$10$hashed", staffRole);

        when(userRepository.findByEmail("staff@mail.com")).thenReturn(Optional.of(staffUser));

        DinerLoginRequest request = new DinerLoginRequest("staff@mail.com", "Comida2026");

        assertThatThrownBy(() -> dinerAuthService.login(request))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> {
                    ApiException apiEx = (ApiException) ex;
                    assertThat(apiEx.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(apiEx.getCode()).isEqualTo("INVALID_CREDENTIALS");
                    assertThat(apiEx.getMessage()).isEqualTo("Credenciales inválidas.");
                });
    }
}
