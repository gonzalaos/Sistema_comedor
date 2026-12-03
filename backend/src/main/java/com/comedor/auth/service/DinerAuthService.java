package com.comedor.auth.service;

import com.comedor.auth.dto.AuthResponseDto;
import com.comedor.auth.dto.DinerLoginRequest;
import com.comedor.auth.dto.DinerProfileDto;
import com.comedor.auth.dto.DinerRegisterRequest;
import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.dto.EstablishmentSummaryDto;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.establishment.service.EstablishmentScheduleService;
import com.comedor.shared.exception.ApiException;
import com.comedor.shared.security.JwtService;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DinerAuthService {

    private static final int MAX_EMAIL_LENGTH = 254;
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    private final UserRepository userRepository;
    private final EstablishmentRepository establishmentRepository;
    private final EstablishmentScheduleService scheduleService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final PasswordPolicy passwordPolicy;

    public DinerAuthService(
            UserRepository userRepository,
            EstablishmentRepository establishmentRepository,
            EstablishmentScheduleService scheduleService,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            PasswordPolicy passwordPolicy
    ) {
        this.userRepository = userRepository;
        this.establishmentRepository = establishmentRepository;
        this.scheduleService = scheduleService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.passwordPolicy = passwordPolicy;
    }

    @Transactional
    public AuthResponseDto register(DinerRegisterRequest request) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();

        String rawEmail = request != null ? request.email() : null;
        String normalizedEmail = null;

        if (rawEmail == null || rawEmail.trim().isEmpty()) {
            fieldErrors.put("email", "El correo electrónico es obligatorio.");
        } else {
            normalizedEmail = rawEmail.trim().toLowerCase();
            if (normalizedEmail.length() > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.matcher(normalizedEmail).matches()) {
                fieldErrors.put("email", "Ingresa un correo electrónico válido.");
            }
        }

        String password = request != null ? request.password() : null;
        String confirmPassword = request != null ? request.confirmPassword() : null;
        Map<String, String> passwordErrors = passwordPolicy.validate(password, confirmPassword);
        fieldErrors.putAll(passwordErrors);

        if (!fieldErrors.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Por favor revisa los datos ingresados.", fieldErrors);
        }

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_ALREADY_EXISTS", "Este correo electrónico ya está registrado.");
        }

        UUID userId = UUID.randomUUID();
        String hashedPassword = passwordEncoder.encode(password);

        User user = new User(userId, normalizedEmail, hashedPassword, UserRole.DINER);
        userRepository.save(user);

        String token = jwtService.generateToken(userId, normalizedEmail, UserRole.DINER);
        Date expiration = jwtService.extractExpiration(token);

        DinerProfileDto profile = new DinerProfileDto(
                userId,
                normalizedEmail,
                UserRole.DINER,
                null,
                false
        );

        return new AuthResponseDto(token, "Bearer", expiration.toInstant(), profile);
    }

    @Transactional
    public AuthResponseDto login(DinerLoginRequest request) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();

        String rawEmail = request != null ? request.email() : null;
        String rawPassword = request != null ? request.password() : null;

        if (rawEmail == null || rawEmail.trim().isEmpty()) {
            fieldErrors.put("email", "El correo electrónico es obligatorio.");
        }
        if (rawPassword == null || rawPassword.isEmpty()) {
            fieldErrors.put("password", "La contraseña es obligatoria.");
        }

        if (!fieldErrors.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Por favor revisa los datos ingresados.", fieldErrors);
        }

        String normalizedEmail = rawEmail.trim().toLowerCase();

        Optional<User> userOpt = userRepository.findByEmail(normalizedEmail);
        if (userOpt.isEmpty()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Credenciales inválidas.");
        }

        User user = userOpt.get();

        if (user.getRole() != UserRole.DINER || !user.isActive() || user.getDeletedAt() != null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Credenciales inválidas.");
        }

        if (!passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Credenciales inválidas.");
        }

        ActiveVenueResolution resolution = resolveActiveVenue(user);

        String token = jwtService.generateToken(user.getId(), user.getEmail(), UserRole.DINER);
        Date expiration = jwtService.extractExpiration(token);

        DinerProfileDto profile = new DinerProfileDto(
                user.getId(),
                user.getEmail(),
                UserRole.DINER,
                resolution.summary(),
                resolution.staleCleared()
        );

        return new AuthResponseDto(token, "Bearer", expiration.toInstant(), profile);
    }

    @Transactional
    public DinerProfileDto getCurrentDiner(UUID userId) {
        if (userId == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Credenciales inválidas.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Credenciales inválidas."));

        if (user.getRole() != UserRole.DINER || !user.isActive() || user.getDeletedAt() != null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Credenciales inválidas.");
        }

        ActiveVenueResolution resolution = resolveActiveVenue(user);

        return new DinerProfileDto(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                resolution.summary(),
                resolution.staleCleared()
        );
    }

    private ActiveVenueResolution resolveActiveVenue(User user) {
        if (user.getActiveEstablishmentId() == null) {
            return new ActiveVenueResolution(null, false);
        }
        Optional<Establishment> venueOpt = establishmentRepository.findById(user.getActiveEstablishmentId());
        if (venueOpt.isPresent() && venueOpt.get().isEnabled()) {
            Establishment venue = venueOpt.get();
            EstablishmentScheduleService.EstablishmentScheduleSnapshot snapshot = scheduleService.buildSummarySnapshot(venue);
            boolean fallbackOpen = snapshot != null ? snapshot.openNow() : scheduleService.isOpenNow(venue);
            EstablishmentSummaryDto summary = EstablishmentScheduleService.toSummaryDto(venue, snapshot, fallbackOpen);
            return new ActiveVenueResolution(summary, false);
        }
        user.setActiveEstablishmentId(null);
        userRepository.save(user);
        return new ActiveVenueResolution(null, true);
    }

    private record ActiveVenueResolution(EstablishmentSummaryDto summary, boolean staleCleared) {
    }
}
