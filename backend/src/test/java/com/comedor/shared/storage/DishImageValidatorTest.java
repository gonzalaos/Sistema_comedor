package com.comedor.shared.storage;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.comedor.shared.exception.ApiException;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;

class DishImageValidatorTest {

    private final DishImageValidator validator = new DishImageValidator();

    @Test
    void detectsValidJpegByMagicBytes() {
        byte[] jpeg = new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0x00, 0x10};
        MockMultipartFile file = new MockMultipartFile("file", "dish.jpg", "image/jpeg", jpeg);

        DishImageValidator.ValidatedImage result = validator.validate(file);

        assertEquals("image/jpeg", result.contentType());
        assertEquals(jpeg.length, result.data().length);
    }

    @Test
    void detectsValidPngByMagicBytes() {
        byte[] png = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00};
        MockMultipartFile file = new MockMultipartFile("file", "dish.png", "image/png", png);

        DishImageValidator.ValidatedImage result = validator.validate(file);

        assertEquals("image/png", result.contentType());
        assertEquals(png.length, result.data().length);
    }

    @Test
    void detectsValidWebpByMagicBytes() {
        byte[] webp = new byte[]{
                'R', 'I', 'F', 'F',
                0x24, 0x00, 0x00, 0x00,
                'W', 'E', 'B', 'P',
                'V', 'P', '8', ' '
        };
        MockMultipartFile file = new MockMultipartFile("file", "dish.webp", "image/webp", webp);

        DishImageValidator.ValidatedImage result = validator.validate(file);

        assertEquals("image/webp", result.contentType());
        assertEquals(webp.length, result.data().length);
    }

    @Test
    void acceptsImageAtExactFiveMegabyteLimit() {
        byte[] payload = new byte[5 * 1024 * 1024];
        payload[0] = (byte) 0xFF;
        payload[1] = (byte) 0xD8;
        payload[2] = (byte) 0xFF;
        MockMultipartFile file = new MockMultipartFile("file", "max.jpg", "image/jpeg", payload);

        DishImageValidator.ValidatedImage result = validator.validate(file);

        assertEquals("image/jpeg", result.contentType());
        assertEquals(5 * 1024 * 1024, result.data().length);
    }

    @Test
    void rejectsImageExceedingFiveMegabytes() {
        byte[] payload = new byte[(5 * 1024 * 1024) + 1];
        payload[0] = (byte) 0xFF;
        payload[1] = (byte) 0xD8;
        payload[2] = (byte) 0xFF;
        MockMultipartFile file = new MockMultipartFile("file", "oversize.jpg", "image/jpeg", payload);

        ApiException ex = assertThrows(ApiException.class, () -> validator.validate(file));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertEquals("FILE_TOO_LARGE", ex.getCode());
    }

    @Test
    void rejectsEmptyOrNullFile() {
        MockMultipartFile empty = new MockMultipartFile("file", "empty.jpg", "image/jpeg", new byte[0]);

        ApiException emptyEx = assertThrows(ApiException.class, () -> validator.validate(empty));
        assertEquals(HttpStatus.BAD_REQUEST, emptyEx.getStatus());
        assertEquals("INVALID_IMAGE_FORMAT", emptyEx.getCode());

        ApiException nullEx = assertThrows(ApiException.class, () -> validator.validate(null));
        assertEquals(HttpStatus.BAD_REQUEST, nullEx.getStatus());
        assertEquals("INVALID_IMAGE_FORMAT", nullEx.getCode());
    }

    @Test
    void rejectsSpoofedMimeAndUnsupportedFormats() {
        byte[] svg = "<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>".getBytes(StandardCharsets.UTF_8);
        MockMultipartFile spoofed = new MockMultipartFile("file", "fake.jpg", "image/jpeg", svg);

        ApiException svgEx = assertThrows(ApiException.class, () -> validator.validate(spoofed));
        assertEquals(HttpStatus.BAD_REQUEST, svgEx.getStatus());
        assertEquals("INVALID_IMAGE_FORMAT", svgEx.getCode());

        byte[] gif = "GIF89a......".getBytes(StandardCharsets.US_ASCII);
        MockMultipartFile gifFile = new MockMultipartFile("file", "anim.gif", "image/gif", gif);

        ApiException gifEx = assertThrows(ApiException.class, () -> validator.validate(gifFile));
        assertEquals(HttpStatus.BAD_REQUEST, gifEx.getStatus());
        assertEquals("INVALID_IMAGE_FORMAT", gifEx.getCode());

        byte[] pdf = "%PDF-1.7...".getBytes(StandardCharsets.US_ASCII);
        MockMultipartFile pdfFile = new MockMultipartFile("file", "doc.pdf", "application/pdf", pdf);

        ApiException pdfEx = assertThrows(ApiException.class, () -> validator.validate(pdfFile));
        assertEquals(HttpStatus.BAD_REQUEST, pdfEx.getStatus());
        assertEquals("INVALID_IMAGE_FORMAT", pdfEx.getCode());
    }
}
