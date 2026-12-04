package com.comedor.inventory.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record AddIngredientBatchRequest(
        @NotNull(message = "La cantidad a ingresar es obligatoria.")
        @DecimalMin(value = "0.001", message = "La cantidad a ingresar debe ser mayor a cero.")
        BigDecimal quantity,

        @NotNull(message = "El costo unitario es obligatorio.")
        @DecimalMin(value = "0.01", message = "El costo unitario debe ser mayor a cero.")
        BigDecimal unitCost
) {
}
