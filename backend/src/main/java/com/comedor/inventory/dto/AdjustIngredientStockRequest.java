package com.comedor.inventory.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record AdjustIngredientStockRequest(
        @NotNull(message = "El stock objetivo es obligatorio.")
        @DecimalMin(value = "0.000", message = "El stock no puede ser menor a cero.")
        BigDecimal targetStock,

        BigDecimal unitCost
) {
}
