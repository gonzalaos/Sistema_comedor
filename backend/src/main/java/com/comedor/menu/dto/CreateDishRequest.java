package com.comedor.menu.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateDishRequest(
        @NotBlank(message = "El nombre del plato es obligatorio.")
        @Size(max = 120, message = "El nombre del plato no puede superar los 120 caracteres.")
        String name,
        @NotBlank(message = "La descripción del plato es obligatoria.")
        @Size(max = 1000, message = "La descripción del plato no puede superar los 1000 caracteres.")
        String description
) {
}
