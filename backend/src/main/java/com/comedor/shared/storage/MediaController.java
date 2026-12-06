package com.comedor.shared.storage;

import java.util.UUID;
import java.util.concurrent.TimeUnit;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Serves stored dish images publicly by opaque UUID with immutable cache headers
@RestController
@RequestMapping("/api/v1/media/dishes")
public class MediaController {

    private final ImageStorageService imageStorageService;

    public MediaController(ImageStorageService imageStorageService) {
        this.imageStorageService = imageStorageService;
    }

    @GetMapping("/{imageId}")
    public ResponseEntity<byte[]> getDishImage(@PathVariable UUID imageId) {
        return imageStorageService.findById(imageId)
                .map(image -> ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(image.contentType()))
                        .cacheControl(CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic().immutable())
                        .header("X-Content-Type-Options", "nosniff")
                        .body(image.data()))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
