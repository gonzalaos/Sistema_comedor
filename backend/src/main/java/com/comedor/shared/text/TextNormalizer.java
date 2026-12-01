package com.comedor.shared.text;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

public final class TextNormalizer {

    private static final Pattern DIACRITICS_PATTERN = Pattern.compile("\\p{M}");
    private static final Pattern WHITESPACE_PATTERN = Pattern.compile("\\s+");

    private TextNormalizer() {
    }

    public static String normalizeEmail(String email) {
        if (email == null) {
            return null;
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }

    public static String normalizeForSearch(String text) {
        if (text == null || text.isBlank()) {
            return "";
        }
        String trimmed = text.trim();
        String nfd = Normalizer.normalize(trimmed, Normalizer.Form.NFD);
        String withoutDiacritics = DIACRITICS_PATTERN.matcher(nfd).replaceAll("");
        String collapsedWhitespace = WHITESPACE_PATTERN.matcher(withoutDiacritics).replaceAll(" ");
        return collapsedWhitespace.toLowerCase(Locale.ROOT);
    }
}
