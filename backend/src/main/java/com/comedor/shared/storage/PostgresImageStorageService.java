package com.comedor.shared.storage;

import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Default PostgreSQL BYTEA adapter implementing ImageStorageService
@Service
public class PostgresImageStorageService implements ImageStorageService {

    private final DishImageRepository dishImageRepository;

    public PostgresImageStorageService(DishImageRepository dishImageRepository) {
        this.dishImageRepository = dishImageRepository;
    }

    @Override
    @Transactional
    public UUID store(byte[] content, String contentType) {
        UUID id = UUID.randomUUID();
        DishImage image = new DishImage(id, contentType, content.length, content);
        dishImageRepository.save(image);
        return id;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<StoredImage> findById(UUID imageId) {
        if (imageId == null) {
            return Optional.empty();
        }
        return dishImageRepository.findById(imageId)
                .map(img -> new StoredImage(img.getId(), img.getContentType(), img.getSizeBytes(), img.getData()));
    }

    @Override
    @Transactional
    public void delete(UUID imageId) {
        if (imageId == null) {
            return;
        }
        dishImageRepository.deleteById(imageId);
    }
}
