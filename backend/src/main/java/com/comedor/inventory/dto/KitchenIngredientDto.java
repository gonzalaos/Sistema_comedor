package com.comedor.inventory.dto;

import com.comedor.inventory.model.IngredientUnit;
import java.math.BigDecimal;
import java.util.UUID;

public record KitchenIngredientDto(
        UUID id,
        String name,
        IngredientUnit unit,
        BigDecimal totalStock
) {
}
