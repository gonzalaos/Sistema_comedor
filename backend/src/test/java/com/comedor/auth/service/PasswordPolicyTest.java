package com.comedor.auth.service;

import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class PasswordPolicyTest {

    private final PasswordPolicy passwordPolicy = new PasswordPolicy();

    @Test
    @DisplayName("Should accept valid password and matching confirmation")
    void shouldAcceptValidPasswordAndConfirmation() {
        Map<String, String> errors = passwordPolicy.validate("Comida2026", "Comida2026");
        assertThat(errors).isEmpty();
    }

    @Test
    @DisplayName("Should accept password with spaces inside preserving verbatim length")
    void shouldAcceptPasswordWithSpaces() {
        Map<String, String> errors = passwordPolicy.validate("mi clave 123", "mi clave 123");
        assertThat(errors).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "   ", "\t\n"})
    @DisplayName("Should reject blank or missing password with canonical message")
    void shouldRejectBlankPassword(String blankPassword) {
        Map<String, String> errors = passwordPolicy.validate(blankPassword, blankPassword);
        assertThat(errors).containsEntry("password", "La contraseña es obligatoria.");
    }

    @Test
    @DisplayName("Should reject null password with canonical message")
    void shouldRejectNullPassword() {
        Map<String, String> errors = passwordPolicy.validate(null, "Comida2026");
        assertThat(errors).containsEntry("password", "La contraseña es obligatoria.");
    }

    @ParameterizedTest
    @ValueSource(strings = {"short1", "abcdefgh", "12345678", "ab1"})
    @DisplayName("Should reject passwords shorter than 8 chars or missing letter/digit")
    void shouldRejectShortOrWeakPassword(String weakPassword) {
        Map<String, String> errors = passwordPolicy.validate(weakPassword, weakPassword);
        assertThat(errors).containsEntry("password", "La contraseña debe tener al menos 8 caracteres, una letra y un número.");
    }

    @Test
    @DisplayName("Should reject password exceeding 72 UTF-8 bytes limit")
    void shouldRejectPasswordExceeding72Bytes() {
        // 73 ASCII characters is 73 UTF-8 bytes
        String tooLong = "A1" + "a".repeat(71);
        Map<String, String> errors = passwordPolicy.validate(tooLong, tooLong);
        assertThat(errors).containsEntry("password", "La contraseña no puede superar los 72 caracteres.");
    }

    @Test
    @DisplayName("Should reject multi-byte characters exceeding 72 UTF-8 bytes limit even if character count <= 72")
    void shouldRejectMultiBytePasswordExceeding72Utf8Bytes() {
        // 'ñ' is 2 UTF-8 bytes. 36 'ñ's = 72 bytes. 37 'ñ's = 74 bytes.
        String multiByte = "A1" + "ñ".repeat(36); // 2 + 72 = 74 bytes
        Map<String, String> errors = passwordPolicy.validate(multiByte, multiByte);
        assertThat(errors).containsEntry("password", "La contraseña no puede superar los 72 caracteres.");
    }

    @Test
    @DisplayName("Should accept exactly 72 UTF-8 bytes password")
    void shouldAcceptExactly72Utf8BytesPassword() {
        String exact72 = "A1" + "a".repeat(70); // 72 bytes
        Map<String, String> errors = passwordPolicy.validate(exact72, exact72);
        assertThat(errors).doesNotContainKey("password");
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "   "})
    @DisplayName("Should reject blank or missing confirmPassword with canonical message")
    void shouldRejectBlankConfirmation(String blankConfirm) {
        Map<String, String> errors = passwordPolicy.validate("Comida2026", blankConfirm);
        assertThat(errors).containsEntry("confirmPassword", "Confirma tu contraseña.");
    }

    @Test
    @DisplayName("Should reject null confirmPassword with canonical message")
    void shouldRejectNullConfirmation() {
        Map<String, String> errors = passwordPolicy.validate("Comida2026", null);
        assertThat(errors).containsEntry("confirmPassword", "Confirma tu contraseña.");
    }

    @Test
    @DisplayName("Should reject mismatched passwords with canonical message")
    void shouldRejectMismatchedConfirmation() {
        Map<String, String> errors = passwordPolicy.validate("Comida2026", "Comida2027");
        assertThat(errors).containsEntry("confirmPassword", "Las contraseñas no coinciden.");
    }
}
