package com.comedor.auth.service;

import com.comedor.auth.dto.StaffAuthResponseDto;
import com.comedor.auth.dto.StaffLoginRequest;
import com.comedor.auth.dto.StaffProfileDto;
import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.dto.EstablishmentSummaryDto;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.establishment.service.EstablishmentScheduleService;
import com.comedor.shared.exception.ApiException;
import com.comedor.shared.security.JwtService;
import com.comedor.shared.text.TextNormalizer;
import java.time.Instant;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StaffAuthService {

    private static final String INVALID_CREDENTIALS_MESSAGE = "Credenciales inválidas.";

    private final UserRepository userRepository;
    private final EstablishmentRepository establishmentRepository;
    private final EstablishmentScheduleService scheduleService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public StaffAuthService(
            UserRepository userRepository,
            EstablishmentRepository establishmentRepository,
            EstablishmentScheduleService scheduleService,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.establishmentRepository = establishmentRepository;
        this.scheduleService = scheduleService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public StaffAuthResponseDto login(StaffLoginRequest request) {
        String normalizedEmail = TextNormalizer.normalizeEmail(request.email());

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(this::invalidCredentials);

        if (user.getRole() == UserRole.DINER || !user.isActive() || user.getDeletedAt() != null) {
            throw invalidCredentials();
        }

        if (user.getEstablishmentId() == null) {
            throw invalidCredentials();
        }

        Establishment establishment = establishmentRepository.findById(user.getEstablishmentId())
                .filter(Establishment::isEnabled)
                .orElseThrow(this::invalidCredentials);

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw invalidCredentials();
        }

        String token = jwtService.generateToken(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                establishment.getId()
        );
        Instant expiresAt = jwtService.extractExpiration(token).toInstant();

        StaffProfileDto profile = toProfileDto(user, establishment);
        return new StaffAuthResponseDto(token, "Bearer", expiresAt, profile);
    }

    @Transactional(readOnly = true)
    public StaffProfileDto getCurrentStaff(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(this::invalidCredentials);

        if (user.getRole() == UserRole.DINER || !user.isActive() || user.getDeletedAt() != null) {
            throw invalidCredentials();
        }

        if (user.getEstablishmentId() == null) {
            throw invalidCredentials();
        }

        Establishment establishment = establishmentRepository.findById(user.getEstablishmentId())
                .filter(Establishment::isEnabled)
                .orElseThrow(this::invalidCredentials);

        return toProfileDto(user, establishment);
    }

    private StaffProfileDto toProfileDto(User user, Establishment establishment) {
        EstablishmentScheduleService.EstablishmentScheduleSnapshot snapshot =
                scheduleService.buildSummarySnapshot(establishment);
        boolean fallbackOpen = snapshot != null ? snapshot.openNow() : scheduleService.isOpenNow(establishment);
        EstablishmentSummaryDto summary =
                EstablishmentScheduleService.toSummaryDto(establishment, snapshot, fallbackOpen);
        return new StaffProfileDto(user.getId(), user.getEmail(), user.getRole(), summary);
    }

    private ApiException invalidCredentials() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", INVALID_CREDENTIALS_MESSAGE);
    }
}
