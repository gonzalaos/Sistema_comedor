package com.comedor.auth.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.comedor.auth.dto.CreateStaffRequest;
import com.comedor.auth.dto.StaffCreatedResponseDto;
import com.comedor.auth.dto.StaffMemberDto;
import com.comedor.auth.dto.UpdateStaffRoleRequest;
import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.shared.email.EmailSender;
import com.comedor.shared.exception.ApiException;
import java.util.List;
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
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AdminStaffServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private EstablishmentRepository establishmentRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private TemporaryPasswordGenerator passwordGenerator;

    @Mock
    private EmailSender emailSender;

    private AdminStaffService service;
    private UUID establishmentId;

    @BeforeEach
    void setUp() {
        service = new AdminStaffService(
                userRepository,
                establishmentRepository,
                passwordEncoder,
                passwordGenerator,
                emailSender
        );
        establishmentId = UUID.randomUUID();
        Establishment venue = new Establishment(
                establishmentId, "Comedor Central", "comedor central", "comedor-central",
                Establishment.DEFAULT_TIMEZONE, true, true
        );
        lenient().when(establishmentRepository.findById(establishmentId)).thenReturn(Optional.of(venue));
    }

    @Test
    @DisplayName("Should create CHEF with corporate email, hashed temp password and dispatch credentials")
    void shouldCreateStaffMember() {
        when(userRepository.existsByContactEmail("sofia.martinez@gmail.com")).thenReturn(false);
        when(userRepository.existsByEmail("sofia.martinez@comedor-central.com")).thenReturn(false);
        when(passwordGenerator.generate()).thenReturn("K9mP4xQ2nR8v");
        when(passwordEncoder.encode("K9mP4xQ2nR8v")).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        StaffCreatedResponseDto result = service.createStaffMember(
                establishmentId,
                new CreateStaffRequest("Sofía", "Martínez", "  Sofia.Martinez@Gmail.com ", UserRole.CHEF)
        );

        assertThat(result.staff().corporateEmail()).isEqualTo("sofia.martinez@comedor-central.com");
        assertThat(result.staff().contactEmail()).isEqualTo("sofia.martinez@gmail.com");
        assertThat(result.staff().role()).isEqualTo(UserRole.CHEF);
        assertThat(result.temporaryPassword()).isEqualTo("K9mP4xQ2nR8v");
        assertThat(result.emailSent()).isTrue();
        assertThat(result.emailWarning()).isNull();

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();
        assertThat(saved.getFirstName()).isEqualTo("Sofía");
        assertThat(saved.getLastName()).isEqualTo("Martínez");
        assertThat(saved.getPasswordHash()).isEqualTo("hashed");
        assertThat(saved.getEstablishmentId()).isEqualTo(establishmentId);
        assertThat(saved.isActive()).isTrue();

        verify(emailSender).sendStaffCredentials(
                "sofia.martinez@gmail.com", "Sofía", "Comedor Central", "Chef",
                "sofia.martinez@comedor-central.com", "K9mP4xQ2nR8v"
        );
    }

    @Test
    @DisplayName("Should suffix corporate email with 2 then 3 on homonym collisions")
    void shouldSuffixHomonyms() {
        when(userRepository.existsByContactEmail(anyString())).thenReturn(false);
        when(userRepository.existsByEmail("maria.perez@comedor-central.com")).thenReturn(true);
        when(userRepository.existsByEmail("maria.perez2@comedor-central.com")).thenReturn(true);
        when(userRepository.existsByEmail("maria.perez3@comedor-central.com")).thenReturn(false);
        when(passwordGenerator.generate()).thenReturn("Abcdefg12345");
        when(passwordEncoder.encode(anyString())).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        StaffCreatedResponseDto result = service.createStaffMember(
                establishmentId,
                new CreateStaffRequest("María José", "Pérez", "maria3@example.com", UserRole.COUNTER_MANAGER)
        );

        assertThat(result.staff().corporateEmail()).isEqualTo("maria.perez3@comedor-central.com");
    }

    @Test
    @DisplayName("Should reject duplicate contactEmail with 409 CONTACT_EMAIL_ALREADY_EXISTS")
    void shouldRejectDuplicateContactEmail() {
        when(userRepository.existsByContactEmail("dup@example.com")).thenReturn(true);

        assertThatThrownBy(() -> service.createStaffMember(
                establishmentId,
                new CreateStaffRequest("Ana", "Lopez", "dup@example.com", UserRole.CHEF)
        )).isInstanceOf(ApiException.class).satisfies(ex -> {
            ApiException api = (ApiException) ex;
            assertThat(api.getStatus()).isEqualTo(HttpStatus.CONFLICT);
            assertThat(api.getCode()).isEqualTo("CONTACT_EMAIL_ALREADY_EXISTS");
        });
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should reject DINER role, blank names and malformed contact email with 400")
    void shouldValidateInput() {
        assertThatThrownBy(() -> service.createStaffMember(
                establishmentId,
                new CreateStaffRequest("Ana", "Lopez", "ana@example.com", UserRole.DINER)
        )).isInstanceOf(ApiException.class).satisfies(ex -> {
            ApiException api = (ApiException) ex;
            assertThat(api.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
            assertThat(api.getFieldErrors()).containsKey("role");
        });

        assertThatThrownBy(() -> service.createStaffMember(
                establishmentId,
                new CreateStaffRequest("  ", "", "not-an-email", UserRole.CHEF)
        )).isInstanceOf(ApiException.class).satisfies(ex -> {
            ApiException api = (ApiException) ex;
            assertThat(api.getFieldErrors()).containsEntry("firstName", "El nombre es obligatorio.");
            assertThat(api.getFieldErrors()).containsEntry("lastName", "El apellido es obligatorio.");
            assertThat(api.getFieldErrors()).containsEntry("contactEmail", "Ingresa un correo personal válido.");
        });
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should keep persisted account and report emailSent=false when SMTP fails")
    void shouldBeResilientToSmtpFailure() {
        when(userRepository.existsByContactEmail(anyString())).thenReturn(false);
        when(userRepository.existsByEmail(anyString())).thenReturn(false);
        when(passwordGenerator.generate()).thenReturn("Abcdefg12345");
        when(passwordEncoder.encode(anyString())).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        doThrow(new RuntimeException("smtp down")).when(emailSender)
                .sendStaffCredentials(anyString(), anyString(), anyString(), anyString(), anyString(), eq("Abcdefg12345"));

        StaffCreatedResponseDto result = service.createStaffMember(
                establishmentId,
                new CreateStaffRequest("Luis", "Diaz", "luis@example.com", UserRole.ADMIN)
        );

        assertThat(result.emailSent()).isFalse();
        assertThat(result.emailWarning()).isEqualTo(
                "La cuenta fue creada, pero no pudimos enviar el correo automático. Comparte las credenciales manualmente."
        );
        assertThat(result.temporaryPassword()).isEqualTo("Abcdefg12345");
        verify(userRepository).save(any(User.class));
    }

    @Test
    @DisplayName("Should list active staff scoped strictly to caller establishment")
    void shouldListActiveStaff() {
        User chef = new User(UUID.randomUUID(), "chef@comedor-central.com", "hash", UserRole.CHEF);
        chef.setFirstName("Carlos");
        chef.setLastName("Gomez");
        chef.setContactEmail("carlos@mail.com");
        chef.setEstablishmentId(establishmentId);
        chef.setActive(true);

        when(userRepository.findByEstablishmentIdAndActiveTrueAndDeletedAtIsNullOrderByCreatedAtAsc(establishmentId))
                .thenReturn(List.of(chef));

        List<StaffMemberDto> roster = service.listActiveStaff(establishmentId);

        assertThat(roster).hasSize(1);
        assertThat(roster.get(0).corporateEmail()).isEqualTo("chef@comedor-central.com");
        assertThat(roster.get(0).role()).isEqualTo(UserRole.CHEF);
    }

    @Test
    @DisplayName("Should update role across operational roles when last-admin invariant holds")
    void shouldUpdateStaffRole() {
        UUID staffId = UUID.randomUUID();
        User target = new User(staffId, "admin2@comedor-central.com", "hash", UserRole.ADMIN);
        target.setFirstName("Lucia");
        target.setLastName("Perez");
        target.setContactEmail("lucia2@mail.com");
        target.setEstablishmentId(establishmentId);
        target.setActive(true);

        when(userRepository.findByIdAndEstablishmentIdAndActiveTrueAndDeletedAtIsNull(staffId, establishmentId))
                .thenReturn(Optional.of(target));
        when(userRepository.countByEstablishmentIdAndRoleAndActiveTrueAndDeletedAtIsNull(establishmentId, UserRole.ADMIN))
                .thenReturn(2L);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        StaffMemberDto updated = service.updateStaffRole(
                establishmentId,
                staffId,
                new UpdateStaffRoleRequest(UserRole.CHEF)
        );

        assertThat(updated.role()).isEqualTo(UserRole.CHEF);
        verify(userRepository).save(target);
    }

    @Test
    @DisplayName("Should reject demoting the sole active ADMIN with 409 LAST_ADMIN_REQUIRED")
    void shouldRejectLastAdminDemotion() {
        UUID adminId = UUID.randomUUID();
        User soleAdmin = new User(adminId, "admin@comedor-central.com", "hash", UserRole.ADMIN);
        soleAdmin.setEstablishmentId(establishmentId);
        soleAdmin.setActive(true);

        when(userRepository.findByIdAndEstablishmentIdAndActiveTrueAndDeletedAtIsNull(adminId, establishmentId))
                .thenReturn(Optional.of(soleAdmin));
        when(userRepository.countByEstablishmentIdAndRoleAndActiveTrueAndDeletedAtIsNull(establishmentId, UserRole.ADMIN))
                .thenReturn(1L);

        assertThatThrownBy(() -> service.updateStaffRole(
                establishmentId,
                adminId,
                new UpdateStaffRoleRequest(UserRole.CHEF)
        )).isInstanceOf(ApiException.class).satisfies(ex -> {
            ApiException api = (ApiException) ex;
            assertThat(api.getStatus()).isEqualTo(HttpStatus.CONFLICT);
            assertThat(api.getCode()).isEqualTo("LAST_ADMIN_REQUIRED");
            assertThat(api.getMessage()).isEqualTo("No puedes dejar al establecimiento sin al menos un administrador activo.");
        });
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should reject DINER role and return 404 STAFF_NOT_FOUND for cross-establishment targets")
    void shouldRejectDinerRoleAndMissingStaff() {
        UUID staffId = UUID.randomUUID();
        assertThatThrownBy(() -> service.updateStaffRole(
                establishmentId,
                staffId,
                new UpdateStaffRoleRequest(UserRole.DINER)
        )).isInstanceOf(ApiException.class).satisfies(ex -> {
            ApiException api = (ApiException) ex;
            assertThat(api.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
            assertThat(api.getFieldErrors()).containsKey("role");
        });

        when(userRepository.findByIdAndEstablishmentIdAndActiveTrueAndDeletedAtIsNull(staffId, establishmentId))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.updateStaffRole(
                establishmentId,
                staffId,
                new UpdateStaffRoleRequest(UserRole.COUNTER_MANAGER)
        )).isInstanceOf(ApiException.class).satisfies(ex -> {
            ApiException api = (ApiException) ex;
            assertThat(api.getStatus()).isEqualTo(HttpStatus.NOT_FOUND);
            assertThat(api.getCode()).isEqualTo("STAFF_NOT_FOUND");
        });
    }
}
