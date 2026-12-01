package com.comedor.auth.dto;

import java.time.Instant;

public record StaffAuthResponseDto(
        String accessToken,
        String tokenType,
        Instant expiresAt,
        StaffProfileDto staff
) {
}
