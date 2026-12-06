package com.comedor.inventory.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record IngredientStockChangedEvent(
        UUID establishmentId,
        UUID ingredientId,
        BigDecimal newTotalStock,
        Instant occurredAt
) {
}
