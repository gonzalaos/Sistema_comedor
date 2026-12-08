package com.comedor.shared.storage;

import java.util.Optional;
import java.util.UUID;

// Decoupled storage port for dish images (Constitution Principle I)
public interface ImageStorageService {

    UUID store(byte[] content, String contentType);

    Optional<StoredImage> findById(UUID imageId);

    void delete(UUID imageId);
}
