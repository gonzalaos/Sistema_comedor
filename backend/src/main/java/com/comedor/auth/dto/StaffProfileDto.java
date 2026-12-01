package com.comedor.auth.dto;

import com.comedor.auth.model.UserRole;
import com.comedor.establishment.dto.EstablishmentSummaryDto;
import java.util.UUID;

public record StaffProfileDto(
        UUID id,
        String email,
        UserRole role,
        EstablishmentSummaryDto establishment
) {
}
