package com.comedor.inventory.controller;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.inventory.dto.KitchenIngredientDto;
import com.comedor.inventory.model.IngredientUnit;
import com.comedor.inventory.service.InventoryService;
import com.comedor.shared.exception.GlobalExceptionHandler;
import com.comedor.shared.security.JwtAuthenticationFilter;
import com.comedor.shared.security.JwtProperties;
import com.comedor.shared.security.JwtService;
import com.comedor.shared.security.SecurityConfig;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = KitchenInventoryController.class)
@Import({
    SecurityConfig.class,
    JwtService.class,
    JwtAuthenticationFilter.class,
    JwtProperties.class,
    GlobalExceptionHandler.class
})
class KitchenInventoryControllerTest {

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
    private String chefToken;
    private String adminToken;
    private String dinerToken;

    @BeforeEach
    void setUp() {
        establishmentId = UUID.randomUUID();
        Establishment est = new Establishment(establishmentId, "Comedor Central", "comedor central", true, true);
        when(establishmentRepository.findById(establishmentId)).thenReturn(Optional.of(est));

        chefToken = tokenFor("chef@comedor.com", UserRole.CHEF, establishmentId);
        adminToken = tokenFor("admin@comedor.com", UserRole.ADMIN, establishmentId);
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
    void listKitchenIngredientsReturnsActiveCatalogWithoutCostsOrBatchesForChef() throws Exception {
        when(inventoryService.listKitchenIngredients(establishmentId, "tom"))
                .thenReturn(List.of(new KitchenIngredientDto(
                        UUID.randomUUID(),
                        "Tomate",
                        IngredientUnit.KILOGRAM,
                        new BigDecimal("8.000")
                )));

        mockMvc.perform(get("/api/v1/kitchen/ingredients")
                        .param("q", "tom")
                        .header("Authorization", "Bearer " + chefToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Tomate"))
                .andExpect(jsonPath("$[0].unit").value("kg"))
                .andExpect(jsonPath("$[0].totalStock").value(8.000))
                .andExpect(jsonPath("$[0].unitCost").doesNotExist())
                .andExpect(jsonPath("$[0].batches").doesNotExist());
    }

    @Test
    void nonChefRolesReceiveForbiddenOnKitchenIngredientsEndpoint() throws Exception {
        mockMvc.perform(get("/api/v1/kitchen/ingredients")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/kitchen/ingredients")
                        .header("Authorization", "Bearer " + dinerToken))
                .andExpect(status().isForbidden());
    }
}
