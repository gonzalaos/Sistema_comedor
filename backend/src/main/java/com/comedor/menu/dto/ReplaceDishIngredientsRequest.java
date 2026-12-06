package com.comedor.menu.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record ReplaceDishIngredientsRequest(
        @NotNull(message = "La lista de ingredientes es obligatoria.")
        List<@Valid RecipeIngredientInput> ingredients
) {
}
