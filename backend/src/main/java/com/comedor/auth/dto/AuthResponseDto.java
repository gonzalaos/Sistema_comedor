package com.comedor.auth.dto;

import java.time.Instant;

public record AuthResponseDto(
        String accessToken,
        String tokenType,
        Instant expiresAt,
        DinerProfileDto diner
) {
}
