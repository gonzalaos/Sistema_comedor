package com.comedor.establishment.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record SelectEstablishmentRequest(
        @NotNull(message = "El identificador del establecimiento es obligatorio.")
        UUID establishmentId
) {
}
