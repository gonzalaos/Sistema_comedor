package com.comedor.inventory.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record IngredientBatchDto(
        UUID id,
        BigDecimal initialQuantity,
        BigDecimal remainingQuantity,
        BigDecimal unitCost,
        Instant createdAt
) {
}
