package com.comedor.menu.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.UUID;

public record RecipeIngredientInput(
        @NotNull(message = "El ingrediente es obligatorio.")
        UUID ingredientId,
        @NotNull(message = "La cantidad por porción es obligatoria.")
        @DecimalMin(value = "0.001", message = "La cantidad por porción debe ser mayor a cero.")
        @Digits(integer = 11, fraction = 3, message = "La cantidad admite hasta 3 decimales.")
        BigDecimal quantity
) {
}
