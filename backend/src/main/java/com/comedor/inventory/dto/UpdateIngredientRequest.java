package com.comedor.inventory.dto;

import com.comedor.inventory.model.IngredientUnit;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateIngredientRequest(
        @NotBlank(message = "El nombre del ingrediente es obligatorio.")
        @Size(max = 120, message = "El nombre del ingrediente no puede superar los 120 caracteres.")
        String name,

        @NotNull(message = "La unidad de medida es obligatoria.")
        IngredientUnit unit
) {
}
