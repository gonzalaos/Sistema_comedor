package com.comedor.auth.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class TemporaryPasswordGeneratorTest {

    private final PasswordPolicy passwordPolicy = new PasswordPolicy();
    private final TemporaryPasswordGenerator generator = new TemporaryPasswordGenerator();

    @Test
    @DisplayName("Generated temporary passwords satisfy PasswordPolicy across multiple invocations")
    void generatedPasswordsSatisfyPolicy() {
        Set<String> generated = new HashSet<>();
        for (int i = 0; i < 50; i++) {
            String password = generator.generate();
            assertThat(password).isNotNull();
            assertThat(password.length()).isGreaterThanOrEqualTo(8);
            assertThat(password.getBytes(StandardCharsets.UTF_8).length).isLessThanOrEqualTo(72);
            assertThat(passwordPolicy.validate(password, password)).isEmpty();
            generated.add(password);
        }
        assertThat(generated).hasSize(50);
    }
}
