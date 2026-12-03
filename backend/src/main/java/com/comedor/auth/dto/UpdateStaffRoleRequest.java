package com.comedor.auth.dto;

import com.comedor.auth.model.UserRole;
import jakarta.validation.constraints.NotNull;

public record UpdateStaffRoleRequest(
        @NotNull(message = "Selecciona un rol operativo válido (Administrador, Chef o Encargado de mostrador).")
        UserRole role
) {
}
