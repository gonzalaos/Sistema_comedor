package com.comedor.shared.storage;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class PostgresImageStorageServiceTest {

    @Mock
    private DishImageRepository dishImageRepository;

    @InjectMocks
    private PostgresImageStorageService storageService;

    @Test
    void storePersistsDishImageAndReturnsGeneratedUuid() {
        byte[] payload = new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0x01};
        when(dishImageRepository.save(any(DishImage.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UUID id = storageService.store(payload, "image/jpeg");

        assertNotNull(id);
        ArgumentCaptor<DishImage> captor = ArgumentCaptor.forClass(DishImage.class);
        verify(dishImageRepository).save(captor.capture());
        DishImage saved = captor.getValue();
        assertEquals(id, saved.getId());
        assertEquals("image/jpeg", saved.getContentType());
        assertEquals(payload.length, saved.getSizeBytes());
        assertArrayEquals(payload, saved.getData());
    }

    @Test
    void findByIdReturnsStoredImageWhenPresent() {
        UUID id = UUID.randomUUID();
        byte[] payload = new byte[]{1, 2, 3};
        DishImage entity = new DishImage(id, "image/png", payload.length, payload);
        when(dishImageRepository.findById(id)).thenReturn(Optional.of(entity));

        Optional<StoredImage> result = storageService.findById(id);

        assertTrue(result.isPresent());
        assertEquals(id, result.get().id());
        assertEquals("image/png", result.get().contentType());
        assertEquals(3L, result.get().sizeBytes());
        assertArrayEquals(payload, result.get().data());
    }

    @Test
    void findByIdReturnsEmptyWhenMissing() {
        UUID id = UUID.randomUUID();
        when(dishImageRepository.findById(id)).thenReturn(Optional.empty());

        Optional<StoredImage> result = storageService.findById(id);

        assertTrue(result.isEmpty());
    }

    @Test
    void deleteRemovesImageByIdAndIgnoresNull() {
        UUID id = UUID.randomUUID();
        storageService.delete(id);
        verify(dishImageRepository).deleteById(id);

        storageService.delete(null);
        verify(dishImageRepository, never()).deleteById(null);
    }
}
