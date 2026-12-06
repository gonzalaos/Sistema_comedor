package com.comedor.shared.storage;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.shared.exception.GlobalExceptionHandler;
import com.comedor.shared.security.JwtAuthenticationFilter;
import com.comedor.shared.security.JwtProperties;
import com.comedor.shared.security.JwtService;
import com.comedor.shared.security.SecurityConfig;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = MediaController.class)
@Import({
    SecurityConfig.class,
    JwtService.class,
    JwtAuthenticationFilter.class,
    JwtProperties.class,
    GlobalExceptionHandler.class
})
class MediaControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private EstablishmentRepository establishmentRepository;

    @MockitoBean
    private ImageStorageService imageStorageService;

    @Test
    void servesStoredDishImagePubliclyWithImmutableCacheHeaders() throws Exception {
        UUID imageId = UUID.randomUUID();
        byte[] jpeg = new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0};
        when(imageStorageService.findById(imageId))
                .thenReturn(Optional.of(new StoredImage(imageId, "image/jpeg", jpeg.length, jpeg)));

        mockMvc.perform(get("/api/v1/media/dishes/{imageId}", imageId))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "image/jpeg"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Cache-Control", "max-age=31536000, public, immutable"))
                .andExpect(content().bytes(jpeg));
    }

    @Test
    void returnsNotFoundForUnknownImageId() throws Exception {
        UUID missingId = UUID.randomUUID();
        when(imageStorageService.findById(missingId)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/v1/media/dishes/{imageId}", missingId))
                .andExpect(status().isNotFound());
    }
}
