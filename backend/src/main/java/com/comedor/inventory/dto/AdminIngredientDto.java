package com.comedor.inventory.dto;

import com.comedor.inventory.model.IngredientStatus;
import com.comedor.inventory.model.IngredientUnit;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record AdminIngredientDto(
        UUID id,
        String name,
        IngredientUnit unit,
        IngredientStatus status,
        BigDecimal totalStock,
        boolean hasBatches,
        List<IngredientBatchDto> batches
) {
}
