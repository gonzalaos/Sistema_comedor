package com.comedor.establishment.dto;

import java.util.UUID;

public record EstablishmentSummaryDto(
        UUID id,
        String name,
        boolean open
) {
}
