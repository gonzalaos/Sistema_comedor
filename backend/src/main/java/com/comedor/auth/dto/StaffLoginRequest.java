package com.comedor.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record StaffLoginRequest(
        @NotBlank(message = "El correo electrónico es obligatorio.")
        @Email(message = "Ingresa un correo electrónico válido.")
        @Size(max = 254, message = "Ingresa un correo electrónico válido.")
        String email,

        @NotBlank(message = "La contraseña es obligatoria.")
        String password
) {
}
