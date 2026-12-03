package com.comedor.auth.dto;

import com.comedor.auth.model.UserRole;
import jakarta.validation.constraints.Size;

public record CreateStaffRequest(
        @Size(max = 80, message = "El nombre no puede superar los 80 caracteres.")
        String firstName,

        @Size(max = 80, message = "El apellido no puede superar los 80 caracteres.")
        String lastName,

        @Size(max = 254, message = "Ingresa un correo personal válido.")
        String contactEmail,

        UserRole role
) {
}
