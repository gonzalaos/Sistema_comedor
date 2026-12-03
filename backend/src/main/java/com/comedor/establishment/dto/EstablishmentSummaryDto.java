package com.comedor.establishment.dto;

import java.util.List;
import java.util.UUID;

public record EstablishmentSummaryDto(
        UUID id,
        String name,
        boolean open,
        DailyOperatingHoursDto todayHours,
        List<DailyOperatingHoursDto> operatingHours
) {

    public EstablishmentSummaryDto(UUID id, String name, boolean open) {
        this(id, name, open, null, List.of());
    }
}
