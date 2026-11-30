package com.comedor.auth.service;

import com.comedor.auth.dto.AuthResponseDto;
import com.comedor.auth.dto.DinerProfileDto;
import com.comedor.auth.dto.DinerRegisterRequest;
import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.shared.exception.ApiException;
import com.comedor.shared.security.JwtService;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Map;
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
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final PasswordPolicy passwordPolicy;

    public DinerAuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            PasswordPolicy passwordPolicy
    ) {
        this.userRepository = userRepository;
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
}
