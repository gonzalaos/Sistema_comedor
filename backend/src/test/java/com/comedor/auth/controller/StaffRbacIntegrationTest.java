package com.comedor.auth.controller;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.comedor.auth.dto.StaffProfileDto;
import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.auth.service.StaffAuthService;
import com.comedor.establishment.dto.EstablishmentSummaryDto;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.shared.security.JwtAuthenticationFilter;
import com.comedor.shared.security.JwtProperties;
import com.comedor.shared.security.JwtService;
import com.comedor.shared.security.SecurityConfig;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = StaffContextController.class)
@Import({SecurityConfig.class, JwtService.class, JwtAuthenticationFilter.class, JwtProperties.class})
class StaffRbacIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private EstablishmentRepository establishmentRepository;

    @MockitoBean
    private StaffAuthService staffAuthService;

    private UUID centralId;
    private String adminToken;
    private String chefToken;
    private String counterToken;
    private String dinerToken;

    @BeforeEach
    void setUp() {
        centralId = UUID.randomUUID();
        Establishment central = new Establishment(centralId, "Comedor Central", "comedor central", true, true);
        when(establishmentRepository.findById(centralId)).thenReturn(Optional.of(central));

        adminToken = mockUserAndToken("admin.dev@comedor.local", UserRole.ADMIN, centralId, central);
        chefToken = mockUserAndToken("chef.dev@comedor.local", UserRole.CHEF, centralId, central);
        counterToken = mockUserAndToken("counter.dev@comedor.local", UserRole.COUNTER_MANAGER, centralId, central);
        dinerToken = mockUserAndToken("diner@mail.com", UserRole.DINER, null, central);
    }

    @Test
    @DisplayName("Allows Staff on /api/v1/staff/me and denies DINER with 403")
    void testStaffMeEndpoint() throws Exception {
        mockMvc.perform(get("/api/v1/staff/me")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("admin.dev@comedor.local"))
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andExpect(jsonPath("$.establishment.id").value(centralId.toString()));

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

    @Test
    @DisplayName("Allows CHEF on /api/v1/kitchen/context and denies ADMIN, COUNTER_MANAGER, and DINER with 403")
    void testKitchenContextRbac() throws Exception {
        mockMvc.perform(get("/api/v1/kitchen/context")
                        .header("Authorization", "Bearer " + chefToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("CHEF"));

        mockMvc.perform(get("/api/v1/kitchen/context")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/kitchen/context")
                        .header("Authorization", "Bearer " + counterToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/kitchen/context")
                        .header("Authorization", "Bearer " + dinerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Allows COUNTER_MANAGER on /api/v1/counter/context and denies ADMIN, CHEF, and DINER with 403")
    void testCounterContextRbac() throws Exception {
        mockMvc.perform(get("/api/v1/counter/context")
                        .header("Authorization", "Bearer " + counterToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("COUNTER_MANAGER"));

        mockMvc.perform(get("/api/v1/counter/context")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/counter/context")
                        .header("Authorization", "Bearer " + chefToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/counter/context")
                        .header("Authorization", "Bearer " + dinerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Returns 200 on /api/v1/staff/me for active staff reload persistence")
    void testStaffMeReloadPersistence() throws Exception {
        mockMvc.perform(get("/api/v1/staff/me")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andExpect(jsonPath("$.email").value("admin.dev@comedor.local"));
    }

    @Test
    @DisplayName("Returns 401 on /staff/me and /admin/context when user is deactivated mid-session")
    void testMidSessionUserDeactivationReturns401() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID estId = UUID.randomUUID();
        User deactivatedUser = new User(userId, "suspended@comedor.local", "hashed", UserRole.ADMIN);
        deactivatedUser.setActive(false);
        deactivatedUser.setEstablishmentId(estId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(deactivatedUser));

        String token = jwtService.generateToken(userId, "suspended@comedor.local", UserRole.ADMIN, estId);

        mockMvc.perform(get("/api/v1/staff/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/admin/context")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Returns 401 on /staff/me and /kitchen/context when establishment is disabled mid-session")
    void testMidSessionEstablishmentDeactivationReturns401() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID estId = UUID.randomUUID();
        User activeChef = new User(userId, "chef.disabled@comedor.local", "hashed", UserRole.CHEF);
        activeChef.setActive(true);
        activeChef.setEstablishmentId(estId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(activeChef));

        Establishment disabledEst = new Establishment(estId, "Comedor Cerrado", "Dirección", false, false);
        when(establishmentRepository.findById(estId)).thenReturn(Optional.of(disabledEst));

        String token = jwtService.generateToken(userId, "chef.disabled@comedor.local", UserRole.CHEF, estId);

        mockMvc.perform(get("/api/v1/staff/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/kitchen/context")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    private String mockUserAndToken(String email, UserRole role, UUID estId, Establishment central) {
        UUID userId = UUID.randomUUID();
        User user = new User(userId, email, "hashed", role);
        user.setActive(true);
        user.setEstablishmentId(estId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));

        if (role != UserRole.DINER) {
            when(staffAuthService.getCurrentStaff(userId)).thenReturn(
                    new StaffProfileDto(
                            userId,
                            email,
                            role,
                            new EstablishmentSummaryDto(central.getId(), central.getName(), central.isOpen())
                    )
            );
        }

        return jwtService.generateToken(userId, email, role, estId);
    }
}
