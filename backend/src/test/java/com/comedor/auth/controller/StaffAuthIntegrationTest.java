package com.comedor.auth.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.shared.AbstractIntegrationTest;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

@AutoConfigureMockMvc
class StaffAuthIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EstablishmentRepository establishmentRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private Establishment enabledEstablishment;
    private Establishment disabledEstablishment;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
        establishmentRepository.deleteAll();

        enabledEstablishment = establishmentRepository.save(
                new Establishment(UUID.randomUUID(), "Comedor Central", "comedor central", true, true)
        );
        disabledEstablishment = establishmentRepository.save(
                new Establishment(UUID.randomUUID(), "Comedor Suspendido", "comedor suspendido", false, true)
        );

        saveStaff("admin.dev@comedor.local", "DevPass2026", UserRole.ADMIN, enabledEstablishment.getId(), true);
        saveStaff("chef.dev@comedor.local", "DevPass2026", UserRole.CHEF, enabledEstablishment.getId(), true);
        saveStaff("counter.dev@comedor.local", "DevPass2026", UserRole.COUNTER_MANAGER, enabledEstablishment.getId(), true);
        saveStaff("suspended.dev@comedor.local", "DevPass2026", UserRole.CHEF, enabledEstablishment.getId(), false);
        saveStaff("disabledest.dev@comedor.local", "DevPass2026", UserRole.CHEF, disabledEstablishment.getId(), true);

        User diner = new User(UUID.randomUUID(), "diner@mail.com", passwordEncoder.encode("DevPass2026"), UserRole.DINER);
        userRepository.save(diner);
    }

    @Test
    @DisplayName("Authenticates active ADMIN, CHEF, and COUNTER_MANAGER with 200")
    void testStaffLoginSuccessAllRoles() throws Exception {
        mockMvc.perform(post("/api/v1/staff/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "  Admin.Dev@Comedor.local ",
                                  "password": "DevPass2026"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.staff.email").value("admin.dev@comedor.local"))
                .andExpect(jsonPath("$.staff.role").value("ADMIN"))
                .andExpect(jsonPath("$.staff.establishment.id").value(enabledEstablishment.getId().toString()))
                .andExpect(jsonPath("$.staff.establishment.name").value("Comedor Central"));

        mockMvc.perform(post("/api/v1/staff/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "chef.dev@comedor.local",
                                  "password": "DevPass2026"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.staff.role").value("CHEF"));

        mockMvc.perform(post("/api/v1/staff/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "counter.dev@comedor.local",
                                  "password": "DevPass2026"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.staff.role").value("COUNTER_MANAGER"));
    }

    @Test
    @DisplayName("Returns 400 VALIDATION_ERROR for malformed email or blank password")
    void testStaffLoginValidationErrors() throws Exception {
        mockMvc.perform(post("/api/v1/staff/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "not-an-email",
                                  "password": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.email").value("Ingresa un correo electrónico válido."))
                .andExpect(jsonPath("$.fieldErrors.password").value("La contraseña es obligatoria."));
    }

    @Test
    @DisplayName("Returns uniform 401 for bad password, unknown email, suspended staff, disabled venue, and DINER")
    void testStaffLoginUniform401() throws Exception {
        String[] payloads = {
            """
            {"email": "admin.dev@comedor.local", "password": "WrongPassword"}
            """,
            """
            {"email": "unknown@comedor.local", "password": "DevPass2026"}
            """,
            """
            {"email": "suspended.dev@comedor.local", "password": "DevPass2026"}
            """,
            """
            {"email": "disabledest.dev@comedor.local", "password": "DevPass2026"}
            """,
            """
            {"email": "diner@mail.com", "password": "DevPass2026"}
            """
        };

        for (String payload : payloads) {
            mockMvc.perform(post("/api/v1/staff/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(payload))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.message").value("Credenciales inválidas."));
        }
    }

    private void saveStaff(String email, String rawPassword, UserRole role, UUID establishmentId, boolean active) {
        User user = new User(UUID.randomUUID(), email, passwordEncoder.encode(rawPassword), role);
        user.setEstablishmentId(establishmentId);
        user.setActive(active);
        userRepository.save(user);
    }
}
