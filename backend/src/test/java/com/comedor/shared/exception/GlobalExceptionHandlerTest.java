package com.comedor.shared.exception;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

class GlobalExceptionHandlerTest {

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders
                .standaloneSetup(new TestController())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    @DisplayName("Handles MethodArgumentNotValidException with 400 VALIDATION_ERROR and fieldErrors")
    void testValidationException() throws Exception {
        mockMvc.perform(post("/test/validation")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.message").value("Por favor revisa los datos ingresados."))
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.timestamp").exists());
    }

    @Test
    @DisplayName("Handles ApiException with its status and code")
    void testApiException() throws Exception {
        mockMvc.perform(get("/test/api-exception"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_EXISTS"))
                .andExpect(jsonPath("$.message").value("Este correo electrónico ya está registrado."))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    @Test
    @DisplayName("Maps DataIntegrityViolationException on uk_users_email to 409 EMAIL_ALREADY_EXISTS")
    void testDataIntegrityViolationExceptionEmail() throws Exception {
        mockMvc.perform(get("/test/unique-constraint"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_EXISTS"))
                .andExpect(jsonPath("$.message").value("Este correo electrónico ya está registrado."))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    @Test
    @DisplayName("Handles generic uncaught exception with 500 INTERNAL_ERROR")
    void testGenericException() throws Exception {
        mockMvc.perform(get("/test/generic-error"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.code").value("INTERNAL_ERROR"))
                .andExpect(jsonPath("$.message").value("No pudimos completar la solicitud. Intenta nuevamente."))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    @RestController
    static class TestController {

        @PostMapping("/test/validation")
        public void testValidation(@Valid @RequestBody DummyDto dto) {
        }

        @GetMapping("/test/api-exception")
        public void testApiException() {
            throw ApiException.conflict("EMAIL_ALREADY_EXISTS", "Este correo electrónico ya está registrado.");
        }

        @GetMapping("/test/unique-constraint")
        public void testUniqueConstraint() {
            throw new DataIntegrityViolationException("duplicate key value violates unique constraint \"uk_users_email\"");
        }

        @GetMapping("/test/generic-error")
        public void testGenericError() {
            throw new RuntimeException("Unexpected internal failure");
        }
    }

    static class DummyDto {
        @NotBlank(message = "El correo electrónico es obligatorio.")
        private String email;

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }
    }
}
