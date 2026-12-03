package com.comedor.auth.controller;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.comedor.auth.dto.CreateStaffRequest;
import com.comedor.auth.dto.StaffCreatedResponseDto;
import com.comedor.auth.dto.StaffMemberDto;
import com.comedor.auth.dto.UpdateStaffRoleRequest;
import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.auth.service.AdminStaffService;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.shared.exception.ApiException;
import com.comedor.shared.exception.GlobalExceptionHandler;
import com.comedor.shared.security.JwtAuthenticationFilter;
import com.comedor.shared.security.JwtProperties;
import com.comedor.shared.security.JwtService;
import com.comedor.shared.security.SecurityConfig;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = AdminStaffController.class)
@Import({SecurityConfig.class, JwtService.class, JwtAuthenticationFilter.class, JwtProperties.class, GlobalExceptionHandler.class})
class AdminStaffIntegrationTest {

    private static final String BODY = """
            { "firstName": "Sofía", "lastName": "Martínez", "contactEmail": "sofia@gmail.com", "role": "CHEF" }
            """;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private EstablishmentRepository establishmentRepository;

    @MockitoBean
    private AdminStaffService adminStaffService;

    private UUID estId;
    private String adminToken;
    private String chefToken;
    private String dinerToken;

    @BeforeEach
    void setUp() {
        estId = UUID.randomUUID();
        Establishment est = new Establishment(estId, "Comedor Central", "comedor central", true, true);
        when(establishmentRepository.findById(estId)).thenReturn(Optional.of(est));
        adminToken = tokenFor("admin@comedor-central.com", UserRole.ADMIN, estId);
        chefToken = tokenFor("chef@comedor-central.com", UserRole.CHEF, estId);
        dinerToken = tokenFor("diner@mail.com", UserRole.DINER, null);
    }

    @Test
    @DisplayName("POST /api/v1/admin/staff returns 201 with credentials for ADMIN scoped to own establishment")
    void shouldCreateStaff() throws Exception {
        StaffMemberDto staff = new StaffMemberDto(
                UUID.randomUUID(), "Sofía", "Martínez", "sofia.martinez@comedor-central.com",
                "sofia@gmail.com", UserRole.CHEF, true, Instant.parse("2026-12-03T12:55:00Z"));
        when(adminStaffService.createStaffMember(ArgumentMatchers.eq(estId), ArgumentMatchers.any(CreateStaffRequest.class)))
                .thenReturn(new StaffCreatedResponseDto(staff, "K9mP4xQ2nR8v", true, null));

        mockMvc.perform(post("/api/v1/admin/staff")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.staff.corporateEmail").value("sofia.martinez@comedor-central.com"))
                .andExpect(jsonPath("$.temporaryPassword").value("K9mP4xQ2nR8v"))
                .andExpect(jsonPath("$.emailSent").value(true));
    }

    @Test
    @DisplayName("POST returns 409 CONTACT_EMAIL_ALREADY_EXISTS and 400 VALIDATION_ERROR from the service")
    void shouldPropagateServiceErrors() throws Exception {
        when(adminStaffService.createStaffMember(ArgumentMatchers.eq(estId), ArgumentMatchers.any()))
                .thenThrow(ApiException.conflict("CONTACT_EMAIL_ALREADY_EXISTS", "Ya existe un empleado registrado con ese correo personal."))
                .thenThrow(ApiException.badRequest("VALIDATION_ERROR", "Por favor revisa los datos ingresados."));

        mockMvc.perform(post("/api/v1/admin/staff")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONTACT_EMAIL_ALREADY_EXISTS"));

        mockMvc.perform(post("/api/v1/admin/staff")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    @DisplayName("POST denies non-ADMIN roles with 403 and anonymous with 401")
    void shouldEnforceAdminRbac() throws Exception {
        mockMvc.perform(post("/api/v1/admin/staff").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/admin/staff")
                        .header("Authorization", "Bearer " + chefToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/admin/staff")
                        .header("Authorization", "Bearer " + dinerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("GET /api/v1/admin/staff returns 200 roster for ADMIN and 403 for non-ADMIN")
    void shouldListStaffForAdmin() throws Exception {
        StaffMemberDto admin = new StaffMemberDto(
                UUID.randomUUID(), "Lucía", "Fernández", "admin.dev@comedor.local",
                "lucia@dev.local", UserRole.ADMIN, true, Instant.parse("2026-12-01T17:00:00Z"));
        when(adminStaffService.listActiveStaff(estId)).thenReturn(List.of(admin));

        mockMvc.perform(get("/api/v1/admin/staff")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].corporateEmail").value("admin.dev@comedor.local"));

        mockMvc.perform(get("/api/v1/admin/staff")
                        .header("Authorization", "Bearer " + chefToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("PATCH /api/v1/admin/staff/{staffId}/role updates role, propagates 409/404, and enforces ADMIN RBAC")
    void shouldUpdateStaffRoleEndpoint() throws Exception {
        UUID staffId = UUID.randomUUID();
        StaffMemberDto updated = new StaffMemberDto(
                staffId, "Carlos", "Gómez", "chef.dev@comedor.local",
                "carlos@dev.local", UserRole.COUNTER_MANAGER, true, Instant.parse("2026-12-01T17:00:00Z"));

        when(adminStaffService.updateStaffRole(
                ArgumentMatchers.eq(estId),
                ArgumentMatchers.eq(staffId),
                ArgumentMatchers.any(UpdateStaffRoleRequest.class)))
                .thenReturn(updated)
                .thenThrow(ApiException.conflict("LAST_ADMIN_REQUIRED", "No puedes dejar al establecimiento sin al menos un administrador activo."))
                .thenThrow(ApiException.notFound("STAFF_NOT_FOUND", "No encontramos al empleado en este establecimiento."));

        String roleBody = """
                { "role": "COUNTER_MANAGER" }
                """;

        mockMvc.perform(patch("/api/v1/admin/staff/" + staffId + "/role")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(roleBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("COUNTER_MANAGER"));

        mockMvc.perform(patch("/api/v1/admin/staff/" + staffId + "/role")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(roleBody))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("LAST_ADMIN_REQUIRED"));

        mockMvc.perform(patch("/api/v1/admin/staff/" + staffId + "/role")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(roleBody))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("STAFF_NOT_FOUND"));

        mockMvc.perform(patch("/api/v1/admin/staff/" + staffId + "/role")
                        .header("Authorization", "Bearer " + chefToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(roleBody))
                .andExpect(status().isForbidden());
    }

    private String tokenFor(String email, UserRole role, UUID establishmentId) {
        UUID userId = UUID.randomUUID();
        User user = new User(userId, email, "$2a$10$hash", role);
        user.setActive(true);
        user.setEstablishmentId(establishmentId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        return role == UserRole.DINER
                ? jwtService.generateToken(userId, email, role)
                : jwtService.generateToken(userId, email, role, establishmentId);
    }
}
