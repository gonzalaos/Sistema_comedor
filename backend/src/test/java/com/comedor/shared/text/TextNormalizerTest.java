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

    @Test
    @DisplayName("Extracts first normalized ASCII lowercase token from multi-word accented names")
    void normalizeNameTokenUsesFirstWordWithoutDiacritics() {
        assertThat(TextNormalizer.normalizeNameToken("  María José  ", "staff")).isEqualTo("maria");
        assertThat(TextNormalizer.normalizeNameToken("Pérez Ñuñez", "user")).isEqualTo("perez");
        assertThat(TextNormalizer.normalizeNameToken("O'Connor   García", "user")).isEqualTo("oconnor");
    }

    @Test
    @DisplayName("Falls back cleanly when name token has no alphanumeric ASCII characters")
    void normalizeNameTokenUsesFallbackWhenEmpty() {
        assertThat(TextNormalizer.normalizeNameToken("   ", "staff")).isEqualTo("staff");
        assertThat(TextNormalizer.normalizeNameToken("---", "user")).isEqualTo("user");
        assertThat(TextNormalizer.normalizeNameToken(null, "staff")).isEqualTo("staff");
    }

    @Test
    @DisplayName("Slugifies establishment names into lowercase ASCII hyphen-separated domain slugs")
    void slugifyEstablishmentNameProducesValidSlug() {
        assertThat(TextNormalizer.slugifyEstablishmentName("  Comedor Central  ")).isEqualTo("comedor-central");
        assertThat(TextNormalizer.slugifyEstablishmentName("Comedor Unión #1!")).isEqualTo("comedor-union-1");
        assertThat(TextNormalizer.slugifyEstablishmentName("   ---   ")).isEqualTo("comedor");
        assertThat(TextNormalizer.slugifyEstablishmentName(null)).isEqualTo("comedor");
    }
}
