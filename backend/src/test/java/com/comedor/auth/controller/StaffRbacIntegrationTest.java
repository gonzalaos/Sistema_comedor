package com.comedor.auth.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.shared.AbstractIntegrationTest;
import com.comedor.shared.security.JwtService;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

@AutoConfigureMockMvc
class StaffRbacIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EstablishmentRepository establishmentRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private Establishment central;
    private String adminToken;
    private String chefToken;
    private String counterToken;
    private String dinerToken;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
        establishmentRepository.deleteAll();

        central = establishmentRepository.save(
                new Establishment(UUID.randomUUID(), "Comedor Central", "comedor central", true, true)
        );

        adminToken = createStaffAndToken("admin.dev@comedor.local", UserRole.ADMIN, central.getId());
        chefToken = createStaffAndToken("chef.dev@comedor.local", UserRole.CHEF, central.getId());
        counterToken = createStaffAndToken("counter.dev@comedor.local", UserRole.COUNTER_MANAGER, central.getId());

        User diner = userRepository.save(
                new User(UUID.randomUUID(), "diner@mail.com", passwordEncoder.encode("DevPass2026"), UserRole.DINER)
        );
        dinerToken = jwtService.generateToken(diner.getId(), diner.getEmail(), diner.getRole());
    }

    @Test
    @DisplayName("Allows Staff on /api/v1/staff/me and denies DINER with 403")
    void testStaffMeEndpoint() throws Exception {
        mockMvc.perform(get("/api/v1/staff/me")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("admin.dev@comedor.local"))
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andExpect(jsonPath("$.establishment.id").value(central.getId().toString()));

        mockMvc.perform(get("/api/v1/staff/me")
                        .header("Authorization", "Bearer " + dinerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/staff/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Allows ADMIN on /api/v1/admin/context and denies CHEF, COUNTER_MANAGER, and DINER with 403")
    void testAdminContextRbac() throws Exception {
        mockMvc.perform(get("/api/v1/admin/context")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"));

        mockMvc.perform(get("/api/v1/admin/context")
                        .header("Authorization", "Bearer " + chefToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/admin/context")
                        .header("Authorization", "Bearer " + counterToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/admin/context")
                        .header("Authorization", "Bearer " + dinerToken))
                .andExpect(status().isForbidden());
    }

    private String createStaffAndToken(String email, UserRole role, UUID establishmentId) {
        User user = new User(UUID.randomUUID(), email, passwordEncoder.encode("DevPass2026"), role);
        user.setEstablishmentId(establishmentId);
        user = userRepository.save(user);
        return jwtService.generateToken(user.getId(), user.getEmail(), user.getRole(), establishmentId);
    }
}
