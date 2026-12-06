package com.comedor.menu.dto;

import com.comedor.inventory.model.IngredientStatus;
import com.comedor.inventory.model.IngredientUnit;
import java.math.BigDecimal;
import java.util.UUID;

// Kitchen-safe recipe ingredient view excluding costs and purchase batches
public record KitchenDishIngredientDto(
        UUID ingredientId,
        String ingredientName,
        IngredientUnit unit,
        String unitLabel,
        BigDecimal quantity,
        IngredientStatus ingredientStatus,
        BigDecimal totalStock,
        boolean outOfStock
) {
}
