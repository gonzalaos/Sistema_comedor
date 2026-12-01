package com.comedor.shared.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.comedor.auth.model.UserRole;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private JwtService jwtService;
    private JwtProperties jwtProperties;

    @BeforeEach
    void setUp() {
        jwtProperties = new JwtProperties();
        jwtProperties.setSecret("404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970");
        jwtProperties.setExpirationSeconds(86400);
        jwtService = new JwtService(jwtProperties);
    }

    @Test
    @DisplayName("Generates token and correctly extracts userId, email, and role")
    void testGenerateAndExtractClaims() {
        UUID userId = UUID.randomUUID();
        String email = "diner@mail.com";
        UserRole role = UserRole.DINER;

        String token = jwtService.generateToken(userId, email, role);

        assertThat(token).isNotBlank();
        assertThat(jwtService.extractUserId(token)).isEqualTo(userId);
        assertThat(jwtService.extractEmail(token)).isEqualTo(email);
        assertThat(jwtService.extractRole(token)).isEqualTo(role);
        assertThat(jwtService.extractEstablishmentId(token)).isNull();
        assertThat(jwtService.isTokenValid(token)).isTrue();
    }

    @Test
    @DisplayName("Generates staff token and correctly extracts establishmentId claim")
    void testGenerateAndExtractStaffEstablishmentClaim() {
        UUID userId = UUID.randomUUID();
        UUID establishmentId = UUID.randomUUID();

        String token = jwtService.generateToken(userId, "chef.dev@comedor.local", UserRole.CHEF, establishmentId);

        assertThat(jwtService.extractUserId(token)).isEqualTo(userId);
        assertThat(jwtService.extractRole(token)).isEqualTo(UserRole.CHEF);
        assertThat(jwtService.extractEstablishmentId(token)).isEqualTo(establishmentId);
    }

    @Test
    @DisplayName("Rejects token with invalid signature")
    void testInvalidSignature() {
        UUID userId = UUID.randomUUID();
        String token = jwtService.generateToken(userId, "diner@mail.com", UserRole.DINER);

        JwtProperties otherProps = new JwtProperties();
        otherProps.setSecret("999E635266556A586E3272357538782F413F4428472B4B6250645367566B5999");
        JwtService otherService = new JwtService(otherProps);

        assertThat(otherService.isTokenValid(token)).isFalse();
    }

    @Test
    @DisplayName("Rejects expired token")
    void testExpiredToken() {
        JwtProperties expiredProps = new JwtProperties();
        expiredProps.setSecret("404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970");
        expiredProps.setExpirationSeconds(-10);
        JwtService expiredService = new JwtService(expiredProps);

        String expiredToken = expiredService.generateToken(UUID.randomUUID(), "expired@mail.com", UserRole.DINER);

        assertThat(jwtService.isTokenValid(expiredToken)).isFalse();
    }
}
