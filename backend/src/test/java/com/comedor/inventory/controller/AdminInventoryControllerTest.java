package com.comedor.inventory.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.inventory.dto.AdminIngredientDto;
import com.comedor.inventory.dto.IngredientBatchDto;
import com.comedor.inventory.model.IngredientStatus;
import com.comedor.inventory.model.IngredientUnit;
import com.comedor.inventory.service.InventoryService;
import com.comedor.shared.exception.ApiException;
import com.comedor.shared.exception.GlobalExceptionHandler;
import com.comedor.shared.security.JwtAuthenticationFilter;
import com.comedor.shared.security.JwtProperties;
import com.comedor.shared.security.JwtService;
import com.comedor.shared.security.SecurityConfig;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = AdminInventoryController.class)
@Import({
    SecurityConfig.class,
    JwtService.class,
    JwtAuthenticationFilter.class,
    JwtProperties.class,
    GlobalExceptionHandler.class
})
class AdminInventoryControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private EstablishmentRepository establishmentRepository;

    @MockitoBean
    private InventoryService inventoryService;

    private UUID establishmentId;
    private String adminToken;
    private String chefToken;
    private String dinerToken;

    @BeforeEach
    void setUp() {
        establishmentId = UUID.randomUUID();
        Establishment est = new Establishment(establishmentId, "Comedor Central", "comedor central", true, true);
        when(establishmentRepository.findById(establishmentId)).thenReturn(Optional.of(est));

        adminToken = tokenFor("admin@comedor.com", UserRole.ADMIN, establishmentId);
        chefToken = tokenFor("chef@comedor.com", UserRole.CHEF, establishmentId);
        dinerToken = tokenFor("diner@comedor.com", UserRole.DINER, null);
    }

    private String tokenFor(String email, UserRole role, UUID estId) {
        UUID userId = UUID.randomUUID();
        User user = new User(userId, email, "$2a$10$hash", role);
        user.setActive(true);
        user.setEstablishmentId(estId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        return role == UserRole.DINER
                ? jwtService.generateToken(userId, email, role)
                : jwtService.generateToken(userId, email, role, estId);
    }

    @Test
    void listIngredientsReturnsAdminCatalogWithDefaultActiveFilter() throws Exception {
        UUID ingredientId = UUID.randomUUID();
        AdminIngredientDto dto = new AdminIngredientDto(
                ingredientId,
                "Tomate",
                IngredientUnit.KILOGRAM,
                IngredientStatus.ACTIVE,
                new BigDecimal("5.000"),
                true,
                List.of(new IngredientBatchDto(
                        UUID.randomUUID(),
                        new BigDecimal("5.000"),
                        new BigDecimal("5.000"),
                        new BigDecimal("1000.00"),
                        Instant.parse("2026-12-04T19:00:00Z")
                ))
        );
        when(inventoryService.listAdminIngredients(establishmentId, "ACTIVE", null))
                .thenReturn(List.of(dto));

        mockMvc.perform(get("/api/v1/admin/ingredients")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Tomate"))
                .andExpect(jsonPath("$[0].unit").value("kg"))
                .andExpect(jsonPath("$[0].batches[0].unitCost").value(1000.00));
    }

    @Test
    void createIngredientReturnsCreatedForValidRequestAndConflictOnDuplicate() throws Exception {
        UUID ingredientId = UUID.randomUUID();
        AdminIngredientDto created = new AdminIngredientDto(
                ingredientId,
                "Sal",
                IngredientUnit.KILOGRAM,
                IngredientStatus.ACTIVE,
                new BigDecimal("0.000"),
                false,
                List.of()
        );
        when(inventoryService.createIngredient(eq(establishmentId), any())).thenReturn(created);

        mockMvc.perform(post("/api/v1/admin/ingredients")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "Sal", "unit": "kg", "initialStock": 0 }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Sal"))
                .andExpect(jsonPath("$.hasBatches").value(false));

        when(inventoryService.createIngredient(eq(establishmentId), any()))
                .thenThrow(ApiException.conflict("INGREDIENT_NAME_DUPLICATE", "Ya existe un ingrediente."));

        mockMvc.perform(post("/api/v1/admin/ingredients")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "Sal", "unit": "kg", "initialStock": 0 }
                                """))
                .andExpect(status().isConflict());
    }

    @Test
    void createIngredientRejectsBlankNameOrNegativeStock() throws Exception {
        mockMvc.perform(post("/api/v1/admin/ingredients")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "", "unit": "kg", "initialStock": -1 }
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void updateDiscontinueAndReactivateReturnOk() throws Exception {
        UUID ingredientId = UUID.randomUUID();
        AdminIngredientDto updated = new AdminIngredientDto(
                ingredientId,
                "Tomate perita",
                IngredientUnit.KILOGRAM,
                IngredientStatus.ACTIVE,
                new BigDecimal("0.000"),
                false,
                List.of()
        );
        AdminIngredientDto discontinued = new AdminIngredientDto(
                ingredientId,
                "Tomate perita",
                IngredientUnit.KILOGRAM,
                IngredientStatus.DISCONTINUED,
                new BigDecimal("0.000"),
                false,
                List.of()
        );
        when(inventoryService.updateIngredient(eq(establishmentId), eq(ingredientId), any())).thenReturn(updated);
        when(inventoryService.discontinueIngredient(establishmentId, ingredientId)).thenReturn(discontinued);
        when(inventoryService.reactivateIngredient(establishmentId, ingredientId)).thenReturn(updated);

        mockMvc.perform(put("/api/v1/admin/ingredients/{id}", ingredientId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "Tomate perita", "unit": "kg" }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Tomate perita"));

        mockMvc.perform(patch("/api/v1/admin/ingredients/{id}/discontinue", ingredientId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DISCONTINUED"));

        mockMvc.perform(patch("/api/v1/admin/ingredients/{id}/reactivate", ingredientId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));
    }

    @Test
    void nonAdminRolesReceiveForbiddenOnAdminInventoryEndpoints() throws Exception {
        mockMvc.perform(get("/api/v1/admin/ingredients")
                        .header("Authorization", "Bearer " + chefToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/admin/ingredients")
                        .header("Authorization", "Bearer " + dinerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "Sal", "unit": "kg", "initialStock": 0 }
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void addBatchAndAdjustStockReturnExpectedStatusesAndRejectInvalidInputs() throws Exception {
        UUID ingredientId = UUID.randomUUID();
        AdminIngredientDto afterRestock = new AdminIngredientDto(
                ingredientId,
                "Tomate",
                IngredientUnit.KILOGRAM,
                IngredientStatus.ACTIVE,
                new BigDecimal("15.000"),
                true,
                List.of()
        );
        AdminIngredientDto afterAdjust = new AdminIngredientDto(
                ingredientId,
                "Tomate",
                IngredientUnit.KILOGRAM,
                IngredientStatus.ACTIVE,
                new BigDecimal("8.000"),
                true,
                List.of()
        );
        when(inventoryService.addIngredientBatch(eq(establishmentId), eq(ingredientId), any()))
                .thenReturn(afterRestock);
        when(inventoryService.adjustIngredientStock(eq(establishmentId), eq(ingredientId), any()))
                .thenReturn(afterAdjust)
                .thenThrow(ApiException.conflict("INGREDIENT_DISCONTINUED", "El ingrediente está discontinuado."));

        mockMvc.perform(post("/api/v1/admin/ingredients/{id}/batches", ingredientId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "quantity": 10, "unitCost": 1400 }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.totalStock").value(15.000));

        mockMvc.perform(patch("/api/v1/admin/ingredients/{id}/stock", ingredientId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "targetStock": 8 }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalStock").value(8.000));

        mockMvc.perform(patch("/api/v1/admin/ingredients/{id}/stock", ingredientId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "targetStock": 8 }
                                """))
                .andExpect(status().isConflict());

        mockMvc.perform(patch("/api/v1/admin/ingredients/{id}/stock", ingredientId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "targetStock": -1 }
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/admin/ingredients/{id}/batches", ingredientId)
                        .header("Authorization", "Bearer " + chefToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "quantity": 10, "unitCost": 1400 }
                                """))
                .andExpect(status().isForbidden());
    }
}
