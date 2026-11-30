package com.comedor.shared.text;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class TextNormalizerTest {

    @Test
    @DisplayName("normalizeEmail trims surrounding whitespace and lowercases with Locale.ROOT")
    void testNormalizeEmail() {
        assertThat(TextNormalizer.normalizeEmail("  Maria.Lopez@Mail.com  ")).isEqualTo("maria.lopez@mail.com");
        assertThat(TextNormalizer.normalizeEmail("DINER@COMEDOR.LOCAL")).isEqualTo("diner@comedor.local");
        assertThat(TextNormalizer.normalizeEmail("   clean@test.com ")).isEqualTo("clean@test.com");
    }

    @Test
    @DisplayName("normalizeEmail returns null when given null")
    void testNormalizeEmailNull() {
        assertThat(TextNormalizer.normalizeEmail(null)).isNull();
    }

    @Test
    @DisplayName("normalizeForSearch folds NFD diacritics, lowercases, collapses whitespace and preserves punctuation")
    void testNormalizeForSearch() {
        assertThat(TextNormalizer.normalizeForSearch("Comedor Unión")).isEqualTo("comedor union");
        assertThat(TextNormalizer.normalizeForSearch("  Café   de   París  ")).isEqualTo("cafe de paris");
        assertThat(TextNormalizer.normalizeForSearch("ÁÉÍÓÚ ñ áéíóú Ñ")).isEqualTo("aeiou n aeiou n");
        assertThat(TextNormalizer.normalizeForSearch("Local-1 - Comedor #4 (Norte)!"))
            .isEqualTo("local-1 - comedor #4 (norte)!");
    }

    @Test
    @DisplayName("normalizeForSearch handles null and blank strings gracefully")
    void testNormalizeForSearchBlankOrNull() {
        assertThat(TextNormalizer.normalizeForSearch(null)).isEmpty();
        assertThat(TextNormalizer.normalizeForSearch("   ")).isEmpty();
    }
}
