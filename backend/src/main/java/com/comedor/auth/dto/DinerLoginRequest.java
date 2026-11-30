package com.comedor.auth.dto;

public record DinerLoginRequest(
        String email,
        String password
) {
}
