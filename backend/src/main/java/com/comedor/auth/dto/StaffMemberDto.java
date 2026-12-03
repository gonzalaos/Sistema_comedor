package com.comedor.auth.dto;

import com.comedor.auth.model.UserRole;
import java.time.Instant;
import java.util.UUID;

public record StaffMemberDto(
        UUID id,
        String firstName,
        String lastName,
        String corporateEmail,
        String contactEmail,
        UserRole role,
        boolean active,
        Instant createdAt
) {
}
