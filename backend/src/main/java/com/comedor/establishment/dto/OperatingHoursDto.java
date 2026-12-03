package com.comedor.establishment.dto;

import java.util.List;
import java.util.UUID;

public record OperatingHoursDto(
        UUID establishmentId,
        String establishmentName,
        String timezone,
        boolean openNow,
        List<DailyOperatingHoursDto> days
) {
}
