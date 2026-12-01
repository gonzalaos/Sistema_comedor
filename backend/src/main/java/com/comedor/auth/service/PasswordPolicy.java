package com.comedor.auth.service;

import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

@Component
public class PasswordPolicy {

    private static final int MIN_LENGTH = 8;
    private static final int MAX_UTF8_BYTES = 72;
    private static final Pattern HAS_LETTER = Pattern.compile(".*\\p{L}.*");
    private static final Pattern HAS_DIGIT = Pattern.compile(".*\\p{N}.*");

    // Validates password and confirmPassword, returning canonical Spanish error messages mapped by field name
    public Map<String, String> validate(String password, String confirmPassword) {
        Map<String, String> errors = new LinkedHashMap<>();

        if (password == null || password.trim().isEmpty()) {
            errors.put("password", "La contraseña es obligatoria.");
        } else {
            byte[] bytes = password.getBytes(StandardCharsets.UTF_8);
            if (bytes.length > MAX_UTF8_BYTES) {
                errors.put("password", "La contraseña no puede superar los 72 caracteres.");
            } else if (password.length() < MIN_LENGTH || !HAS_LETTER.matcher(password).matches() || !HAS_DIGIT.matcher(password).matches()) {
                errors.put("password", "La contraseña debe tener al menos 8 caracteres, una letra y un número.");
            }
        }

        if (confirmPassword == null || confirmPassword.trim().isEmpty()) {
            errors.put("confirmPassword", "Confirma tu contraseña.");
        } else if (password != null && !password.equals(confirmPassword)) {
            errors.put("confirmPassword", "Las contraseñas no coinciden.");
        }

        return errors;
    }
}
