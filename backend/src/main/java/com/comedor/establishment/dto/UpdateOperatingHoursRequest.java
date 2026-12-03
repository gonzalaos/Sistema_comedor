package com.comedor.establishment.dto;

import jakarta.validation.constraints.NotNull;
import java.util.List;

public record UpdateOperatingHoursRequest(
        @NotNull(message = "Debes configurar los 7 días de la semana.")
        List<DailyOperatingHoursDto> days
) {
}
