package com.comedor.shared.storage;

import java.util.UUID;

// Immutable representation of a stored image binary returned by ImageStorageService
public record StoredImage(
        UUID id,
        String contentType,
        long sizeBytes,
        byte[] data
) {
}
