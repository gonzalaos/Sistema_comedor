package com.comedor.auth.dto;

public record StaffCreatedResponseDto(
        StaffMemberDto staff,
        String temporaryPassword,
        boolean emailSent,
        String emailWarning
) {
}
