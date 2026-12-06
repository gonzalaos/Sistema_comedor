package com.comedor.shared.storage;

import com.comedor.shared.exception.ApiException;
import java.io.IOException;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

// Validates uploaded dish images by magic bytes (JPG/PNG/WebP) and 5 MB size cap
@Component
public class DishImageValidator {

    public static final long MAX_SIZE_BYTES = 5L * 1024L * 1024L;

    public record ValidatedImage(String contentType, byte[] data) {
    }

    public ValidatedImage validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest(
                    "INVALID_IMAGE_FORMAT",
                    "La foto debe ser una imagen válida en formato JPG, PNG o WebP."
            );
        }

        if (file.getSize() > MAX_SIZE_BYTES) {
            throw ApiException.badRequest(
                    "FILE_TOO_LARGE",
                    "La imagen supera el tamaño máximo permitido de 5 MB."
            );
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw ApiException.badRequest(
                    "INVALID_IMAGE_FORMAT",
                    "No pudimos leer la imagen seleccionada. Intenta con otro archivo JPG, PNG o WebP."
            );
        }

        if (bytes.length == 0) {
            throw ApiException.badRequest(
                    "INVALID_IMAGE_FORMAT",
                    "La foto debe ser una imagen válida en formato JPG, PNG o WebP."
            );
        }

        if (bytes.length > MAX_SIZE_BYTES) {
            throw ApiException.badRequest(
                    "FILE_TOO_LARGE",
                    "La imagen supera el tamaño máximo permitido de 5 MB."
            );
        }

        String detectedType = detectContentType(bytes);
        if (detectedType == null) {
            throw ApiException.badRequest(
                    "INVALID_IMAGE_FORMAT",
                    "La foto debe ser una imagen válida en formato JPG, PNG o WebP."
            );
        }

        return new ValidatedImage(detectedType, bytes);
    }

    private String detectContentType(byte[] data) {
        if (isJpeg(data)) {
            return "image/jpeg";
        }
        if (isPng(data)) {
            return "image/png";
        }
        if (isWebp(data)) {
            return "image/webp";
        }
        return null;
    }

    private boolean isJpeg(byte[] data) {
        return data.length >= 3
                && (data[0] & 0xFF) == 0xFF
                && (data[1] & 0xFF) == 0xD8
                && (data[2] & 0xFF) == 0xFF;
    }

    private boolean isPng(byte[] data) {
        return data.length >= 8
                && (data[0] & 0xFF) == 0x89
                && data[1] == 0x50
                && data[2] == 0x4E
                && data[3] == 0x47
                && data[4] == 0x0D
                && data[5] == 0x0A
                && data[6] == 0x1A
                && data[7] == 0x0A;
    }

    private boolean isWebp(byte[] data) {
        return data.length >= 12
                && data[0] == 'R'
                && data[1] == 'I'
                && data[2] == 'F'
                && data[3] == 'F'
                && data[8] == 'W'
                && data[9] == 'E'
                && data[10] == 'B'
                && data[11] == 'P';
    }
}
