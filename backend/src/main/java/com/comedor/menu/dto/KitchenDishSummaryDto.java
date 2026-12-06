package com.comedor.menu.dto;

import com.comedor.menu.model.DishStatus;
import java.time.Instant;
import java.util.UUID;

// Kitchen-safe dish list item excluding raw material costs and selling prices
public record KitchenDishSummaryDto(
        UUID id,
        String name,
        String description,
        DishStatus status,
        String photoUrl,
        int ingredientCount,
        boolean hasDiscontinuedIngredients,
        boolean hasOutOfStockIngredients,
        Instant updatedAt
) {
}
