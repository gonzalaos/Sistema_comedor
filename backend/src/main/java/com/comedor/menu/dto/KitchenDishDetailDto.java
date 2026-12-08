package com.comedor.menu.dto;

import com.comedor.menu.model.DishStatus;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

// Kitchen-safe dish detail view excluding raw material costs and selling prices
public record KitchenDishDetailDto(
        UUID id,
        String name,
        String description,
        DishStatus status,
        String photoUrl,
        List<KitchenDishIngredientDto> ingredients,
        Instant createdAt,
        Instant updatedAt
) {
}
