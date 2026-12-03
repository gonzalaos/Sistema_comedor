package com.comedor.auth.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.comedor.auth.dto.StaffAuthResponseDto;
import com.comedor.auth.dto.StaffLoginRequest;
import com.comedor.auth.dto.StaffProfileDto;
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
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

class StaffAuthServiceTest {

    private UserRepository userRepository;
    private EstablishmentRepository establishmentRepository;
    private EstablishmentScheduleService scheduleService;
    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private StaffAuthService staffAuthService;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        establishmentRepository = mock(EstablishmentRepository.class);
        scheduleService = mock(EstablishmentScheduleService.class);
        passwordEncoder = mock(PasswordEncoder.class);
        jwtService = mock(JwtService.class);
        staffAuthService = new StaffAuthService(
                userRepository,
                establishmentRepository,
                scheduleService,
                passwordEncoder,
                jwtService
        );
    }

    @Test
    @DisplayName("Authenticates active Staff with normalized email and dynamic venue open status")
    void testLoginSuccess() {
        UUID userId = UUID.randomUUID();
        UUID establishmentId = UUID.randomUUID();
        User admin = new User(userId, "admin.dev@comedor.local", "hashed", UserRole.ADMIN);
        admin.setActive(true);
        admin.setEstablishmentId(establishmentId);

        Establishment central = new Establishment(establishmentId, "Comedor Central", "comedor central", true, false);

        when(userRepository.findByEmail("admin.dev@comedor.local")).thenReturn(Optional.of(admin));
        when(establishmentRepository.findById(establishmentId)).thenReturn(Optional.of(central));
        when(scheduleService.isOpenNow(central)).thenReturn(true);
        when(passwordEncoder.matches("DevPass2026", "hashed")).thenReturn(true);
        when(jwtService.generateToken(userId, "admin.dev@comedor.local", UserRole.ADMIN, establishmentId))
                .thenReturn("staff-jwt");
        when(jwtService.extractExpiration("staff-jwt"))
                .thenReturn(Date.from(Instant.now().plusSeconds(86400)));

        StaffAuthResponseDto response = staffAuthService.login(
                new StaffLoginRequest("  Admin.Dev@Comedor.Local ", "DevPass2026")
        );

        assertThat(response.accessToken()).isEqualTo("staff-jwt");
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.staff().email()).isEqualTo("admin.dev@comedor.local");
        assertThat(response.staff().role()).isEqualTo(UserRole.ADMIN);
        assertThat(response.staff().establishment().name()).isEqualTo("Comedor Central");
        assertThat(response.staff().establishment().open()).isTrue();
        verify(scheduleService).isOpenNow(central);
    }

    @Test
    @DisplayName("Rejects unknown email, wrong password, inactive/deleted staff, disabled/missing venue, and DINER with uniform 401")
    void testLoginUniform401Rejections() {
        when(userRepository.findByEmail("unknown@comedor.local")).thenReturn(Optional.empty());
        assertUnauthorized(() -> staffAuthService.login(new StaffLoginRequest("unknown@comedor.local", "DevPass2026")));

        UUID dinerId = UUID.randomUUID();
        User diner = new User(dinerId, "diner@mail.com", "hashed", UserRole.DINER);
        when(userRepository.findByEmail("diner@mail.com")).thenReturn(Optional.of(diner));
        assertUnauthorized(() -> staffAuthService.login(new StaffLoginRequest("diner@mail.com", "DevPass2026")));

        UUID chefId = UUID.randomUUID();
        UUID estId = UUID.randomUUID();
        User suspended = new User(chefId, "suspended@comedor.local", "hashed", UserRole.CHEF);
        suspended.setActive(false);
        suspended.setEstablishmentId(estId);
        when(userRepository.findByEmail("suspended@comedor.local")).thenReturn(Optional.of(suspended));
        assertUnauthorized(() -> staffAuthService.login(new StaffLoginRequest("suspended@comedor.local", "DevPass2026")));

        User deleted = new User(chefId, "deleted@comedor.local", "hashed", UserRole.CHEF);
        deleted.setDeletedAt(Instant.now());
        deleted.setEstablishmentId(estId);
        when(userRepository.findByEmail("deleted@comedor.local")).thenReturn(Optional.of(deleted));
        assertUnauthorized(() -> staffAuthService.login(new StaffLoginRequest("deleted@comedor.local", "DevPass2026")));

        User missingEst = new User(chefId, "noest@comedor.local", "hashed", UserRole.CHEF);
        missingEst.setEstablishmentId(null);
        when(userRepository.findByEmail("noest@comedor.local")).thenReturn(Optional.of(missingEst));
        assertUnauthorized(() -> staffAuthService.login(new StaffLoginRequest("noest@comedor.local", "DevPass2026")));

        User disabledEstUser = new User(chefId, "disabled@comedor.local", "hashed", UserRole.CHEF);
        disabledEstUser.setEstablishmentId(estId);
        Establishment disabled = new Establishment(estId, "Comedor Suspendido", "comedor suspendido", false, true);
        when(userRepository.findByEmail("disabled@comedor.local")).thenReturn(Optional.of(disabledEstUser));
        when(establishmentRepository.findById(estId)).thenReturn(Optional.of(disabled));
        assertUnauthorized(() -> staffAuthService.login(new StaffLoginRequest("disabled@comedor.local", "DevPass2026")));

        User wrongPassUser = new User(chefId, "chef@comedor.local", "hashed", UserRole.CHEF);
        wrongPassUser.setEstablishmentId(estId);
        Establishment enabled = new Establishment(estId, "Comedor Central", "comedor central", true, true);
        when(userRepository.findByEmail("chef@comedor.local")).thenReturn(Optional.of(wrongPassUser));
        when(establishmentRepository.findById(estId)).thenReturn(Optional.of(enabled));
        when(passwordEncoder.matches("WrongPass", "hashed")).thenReturn(false);
        assertUnauthorized(() -> staffAuthService.login(new StaffLoginRequest("chef@comedor.local", "WrongPass")));
    }

    @Test
    @DisplayName("Loads current staff profile with establishment summary")
    void testGetCurrentStaff() {
        UUID userId = UUID.randomUUID();
        UUID estId = UUID.randomUUID();
        User chef = new User(userId, "chef.dev@comedor.local", "hashed", UserRole.CHEF);
        chef.setEstablishmentId(estId);
        Establishment central = new Establishment(estId, "Comedor Central", "comedor central", true, true);

        when(userRepository.findById(userId)).thenReturn(Optional.of(chef));
        when(establishmentRepository.findById(estId)).thenReturn(Optional.of(central));
        when(scheduleService.isOpenNow(central)).thenReturn(false);

        StaffProfileDto profile = staffAuthService.getCurrentStaff(userId);

        assertThat(profile.id()).isEqualTo(userId);
        assertThat(profile.role()).isEqualTo(UserRole.CHEF);
        assertThat(profile.establishment().id()).isEqualTo(estId);
        assertThat(profile.establishment().open()).isFalse();
        verify(scheduleService).isOpenNow(central);
    }

    private void assertUnauthorized(org.assertj.core.api.ThrowableAssert.ThrowingCallable call) {
        assertThatThrownBy(call)
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> {
                    ApiException apiEx = (ApiException) ex;
                    assertThat(apiEx.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(apiEx.getMessage()).isEqualTo("Credenciales inválidas.");
                });
    }
}
