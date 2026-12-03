package com.comedor.auth.service;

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
import com.comedor.shared.text.TextNormalizer;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminStaffService {

    private static final Logger log = LoggerFactory.getLogger(AdminStaffService.class);
    private static final int MAX_NAME_LENGTH = 80;
    private static final int MAX_EMAIL_LENGTH = 254;
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");
    private static final String EMAIL_WARNING =
            "La cuenta fue creada, pero no pudimos enviar el correo automático. Comparte las credenciales manualmente.";

    private final UserRepository userRepository;
    private final EstablishmentRepository establishmentRepository;
    private final PasswordEncoder passwordEncoder;
    private final TemporaryPasswordGenerator passwordGenerator;
    private final EmailSender emailSender;

    public AdminStaffService(
            UserRepository userRepository,
            EstablishmentRepository establishmentRepository,
            PasswordEncoder passwordEncoder,
            TemporaryPasswordGenerator passwordGenerator,
            EmailSender emailSender
    ) {
        this.userRepository = userRepository;
        this.establishmentRepository = establishmentRepository;
        this.passwordEncoder = passwordEncoder;
        this.passwordGenerator = passwordGenerator;
        this.emailSender = emailSender;
    }

    @Transactional
    public StaffCreatedResponseDto createStaffMember(UUID establishmentId, CreateStaffRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();
        String firstName = request != null && request.firstName() != null ? request.firstName().trim() : "";
        String lastName = request != null && request.lastName() != null ? request.lastName().trim() : "";
        String contactEmail = request != null ? TextNormalizer.normalizeEmail(request.contactEmail()) : null;
        UserRole role = request != null ? request.role() : null;

        if (firstName.isEmpty()) {
            errors.put("firstName", "El nombre es obligatorio.");
        } else if (firstName.length() > MAX_NAME_LENGTH) {
            errors.put("firstName", "El nombre no puede superar los 80 caracteres.");
        }
        if (lastName.isEmpty()) {
            errors.put("lastName", "El apellido es obligatorio.");
        } else if (lastName.length() > MAX_NAME_LENGTH) {
            errors.put("lastName", "El apellido no puede superar los 80 caracteres.");
        }
        if (contactEmail == null || contactEmail.length() > MAX_EMAIL_LENGTH
                || !EMAIL_PATTERN.matcher(contactEmail).matches()) {
            errors.put("contactEmail", "Ingresa un correo personal válido.");
        }
        if (role == null || role == UserRole.DINER) {
            errors.put("role", "Selecciona un rol operativo válido (Administrador, Chef o Encargado de mostrador).");
        }
        if (!errors.isEmpty()) {
            throw ApiException.badRequest("VALIDATION_ERROR", "Por favor revisa los datos ingresados.", errors);
        }

        Establishment establishment = establishmentRepository.findById(establishmentId)
                .orElseThrow(() -> ApiException.notFound(
                        "ESTABLISHMENT_UNAVAILABLE", "El establecimiento seleccionado no está disponible."));

        if (userRepository.existsByContactEmail(contactEmail)) {
            throw ApiException.conflict(
                    "CONTACT_EMAIL_ALREADY_EXISTS", "Ya existe un empleado registrado con ese correo personal.");
        }

        String corporateEmail = generateCorporateEmail(firstName, lastName, establishment.getSlug());
        String temporaryPassword = passwordGenerator.generate();

        User user = new User(UUID.randomUUID(), corporateEmail, passwordEncoder.encode(temporaryPassword), role);
        user.setFirstName(firstName);
        user.setLastName(lastName);
        user.setContactEmail(contactEmail);
        user.setEstablishmentId(establishmentId);
        user.setActive(true);
        User saved = userRepository.save(user);

        boolean emailSent = true;
        String warning = null;
        try {
            emailSender.sendStaffCredentials(
                    contactEmail, firstName, establishment.getName(), roleLabel(role), corporateEmail, temporaryPassword);
        } catch (RuntimeException ex) {
            // Persisted account is kept; the admin shares credentials manually
            log.error("Failed to dispatch staff credentials email for {}", corporateEmail, ex);
            emailSent = false;
            warning = EMAIL_WARNING;
        }

        return new StaffCreatedResponseDto(toDto(saved), temporaryPassword, emailSent, warning);
    }

    @Transactional(readOnly = true)
    public List<StaffMemberDto> listActiveStaff(UUID establishmentId) {
        return userRepository
                .findByEstablishmentIdAndActiveTrueAndDeletedAtIsNullOrderByCreatedAtAsc(establishmentId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public StaffMemberDto updateStaffRole(UUID establishmentId, UUID staffId, UpdateStaffRoleRequest request) {
        UserRole newRole = request != null ? request.role() : null;
        if (newRole == null || newRole == UserRole.DINER) {
            throw ApiException.badRequest(
                    "VALIDATION_ERROR",
                    "Por favor revisa los datos ingresados.",
                    Map.of("role", "Selecciona un rol operativo válido (Administrador, Chef o Encargado de mostrador).")
            );
        }

        User target = userRepository
                .findByIdAndEstablishmentIdAndActiveTrueAndDeletedAtIsNull(staffId, establishmentId)
                .orElseThrow(() -> ApiException.notFound(
                        "STAFF_NOT_FOUND",
                        "No encontramos al empleado en este establecimiento."
                ));

        if (target.getRole() == UserRole.ADMIN && newRole != UserRole.ADMIN) {
            long activeAdmins = userRepository.countByEstablishmentIdAndRoleAndActiveTrueAndDeletedAtIsNull(
                    establishmentId,
                    UserRole.ADMIN
            );
            if (activeAdmins <= 1) {
                throw ApiException.conflict(
                        "LAST_ADMIN_REQUIRED",
                        "No puedes dejar al establecimiento sin al menos un administrador activo."
                );
            }
        }

        if (target.getRole() == newRole) {
            return toDto(target);
        }

        target.setRole(newRole);
        return toDto(userRepository.save(target));
    }

    private String generateCorporateEmail(String firstName, String lastName, String slug) {
        String first = TextNormalizer.normalizeNameToken(firstName, "staff");
        String last = TextNormalizer.normalizeNameToken(lastName, "user");
        String candidate = first + "." + last + "@" + slug + ".com";
        int suffix = 2;
        while (userRepository.existsByEmail(candidate)) {
            candidate = first + "." + last + suffix + "@" + slug + ".com";
            suffix++;
        }
        return candidate;
    }

    static String roleLabel(UserRole role) {
        return switch (role) {
            case ADMIN -> "Administrador";
            case CHEF -> "Chef";
            case COUNTER_MANAGER -> "Encargado de mostrador";
            default -> role.name();
        };
    }

    private StaffMemberDto toDto(User user) {
        return new StaffMemberDto(
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getEmail(),
                user.getContactEmail(),
                user.getRole(),
                user.isActive(),
                user.getCreatedAt()
        );
    }
}
