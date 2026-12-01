package com.comedor.auth.dto;

public record DinerRegisterRequest(
        String email,
        String password,
        String confirmPassword
) {
}
