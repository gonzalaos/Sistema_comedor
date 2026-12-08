package com.comedor.menu.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.inventory.model.IngredientStatus;
import com.comedor.inventory.model.IngredientUnit;
import com.comedor.menu.dto.KitchenDishDetailDto;
import com.comedor.menu.dto.KitchenDishIngredientDto;
import com.comedor.menu.dto.KitchenDishSummaryDto;
import com.comedor.menu.model.DishStatus;
import com.comedor.menu.service.KitchenDishService;
import com.comedor.shared.exception.ApiException;
import com.comedor.shared.exception.GlobalExceptionHandler;
import com.comedor.shared.security.JwtAuthenticationFilter;
import com.comedor.shared.security.JwtProperties;
import com.comedor.shared.security.JwtService;
import com.comedor.shared.security.SecurityConfig;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = KitchenDishController.class)
@Import({
    SecurityConfig.class,
    JwtService.class,
    JwtAuthenticationFilter.class,
    JwtProperties.class,
    GlobalExceptionHandler.class
})
class KitchenDishControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private EstablishmentRepository establishmentRepository;

    @MockitoBean
    private KitchenDishService kitchenDishService;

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
        User user = new User(userId, email, "hash", role);
        user.setEstablishmentId(estId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        return jwtService.generateToken(userId, email, role, estId);
    }

    @Test
    void listDishesAllowsChefAndExcludesCostFields() throws Exception {
        UUID dishId = UUID.randomUUID();
        when(kitchenDishService.listDishes(establishmentId, DishStatus.DRAFT, "mila"))
                .thenReturn(List.of(new KitchenDishSummaryDto(
                        dishId, "Milanesa", "Al horno", DishStatus.DRAFT, null, 0, false, false, Instant.now()
                )));

        mockMvc.perform(get("/api/v1/kitchen/dishes")
                        .param("status", "DRAFT")
                        .param("search", "mila")
                        .header("Authorization", "Bearer " + chefToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Milanesa"))
                .andExpect(jsonPath("$[0].status").value("DRAFT"))
                .andExpect(jsonPath("$[0].unitCost").doesNotExist())
                .andExpect(jsonPath("$[0].price").doesNotExist());
    }

    @Test
    void createUpdateUploadPhotoAndDeleteWorkForChef() throws Exception {
        UUID dishId = UUID.randomUUID();
        KitchenDishDetailDto created = new KitchenDishDetailDto(
                dishId, "Milanesa", "Al horno", DishStatus.DRAFT, null, List.of(), Instant.now(), Instant.now()
        );
        when(kitchenDishService.createDish(eq(establishmentId), any())).thenReturn(created);
        when(kitchenDishService.getDishDetail(establishmentId, dishId)).thenReturn(created);
        when(kitchenDishService.updateDish(eq(establishmentId), eq(dishId), any())).thenReturn(created);
        when(kitchenDishService.uploadDishPhoto(eq(establishmentId), eq(dishId), any()))
                .thenReturn(new KitchenDishDetailDto(
                        dishId, "Milanesa", "Al horno", DishStatus.DRAFT,
                        "/api/v1/media/dishes/" + UUID.randomUUID(), List.of(), Instant.now(), Instant.now()
                ));
        doNothing().when(kitchenDishService).deleteDish(establishmentId, dishId);

        mockMvc.perform(post("/api/v1/kitchen/dishes")
                        .header("Authorization", "Bearer " + chefToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Milanesa\",\"description\":\"Al horno\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(dishId.toString()));

        mockMvc.perform(get("/api/v1/kitchen/dishes/{id}", dishId)
                        .header("Authorization", "Bearer " + chefToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Milanesa"));

        mockMvc.perform(put("/api/v1/kitchen/dishes/{id}", dishId)
                        .header("Authorization", "Bearer " + chefToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Milanesa\",\"description\":\"Al horno\"}"))
                .andExpect(status().isOk());

        MockMultipartFile file = new MockMultipartFile("file", "dish.jpg", "image/jpeg", new byte[]{1, 2, 3});
        mockMvc.perform(multipart("/api/v1/kitchen/dishes/{id}/photo", dishId)
                        .file(file)
                        .with(req -> {
                            req.setMethod("PUT");
                            return req;
                        })
                        .header("Authorization", "Bearer " + chefToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.photoUrl").isNotEmpty());

        mockMvc.perform(delete("/api/v1/kitchen/dishes/{id}", dishId)
                        .header("Authorization", "Bearer " + chefToken))
                .andExpect(status().isNoContent());
    }

    @Test
    void rejectsNonChefRolesWithForbidden() throws Exception {
        mockMvc.perform(get("/api/v1/kitchen/dishes")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/kitchen/dishes")
                        .header("Authorization", "Bearer " + dinerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void replaceDishIngredientsAllowsChefAndValidatesPayload() throws Exception {
        UUID dishId = UUID.randomUUID();
        UUID ingId = UUID.randomUUID();
        KitchenDishDetailDto updated = new KitchenDishDetailDto(
                dishId,
                "Milanesa",
                "Al horno",
                DishStatus.DRAFT,
                null,
                List.of(new KitchenDishIngredientDto(
                        ingId, "Papa", IngredientUnit.KILOGRAM, "kg",
                        new BigDecimal("0.300"), IngredientStatus.ACTIVE, BigDecimal.ZERO, true
                )),
                Instant.now(),
                Instant.now()
        );
        when(kitchenDishService.replaceDishIngredients(eq(establishmentId), eq(dishId), any()))
                .thenReturn(updated);

        mockMvc.perform(put("/api/v1/kitchen/dishes/{id}/ingredients", dishId)
                        .header("Authorization", "Bearer " + chefToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ingredients\":[{\"ingredientId\":\"" + ingId + "\",\"quantity\":0.300}]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ingredients[0].ingredientName").value("Papa"))
                .andExpect(jsonPath("$.ingredients[0].outOfStock").value(true))
                .andExpect(jsonPath("$.ingredients[0].unitCost").doesNotExist());

        mockMvc.perform(put("/api/v1/kitchen/dishes/{id}/ingredients", dishId)
                        .header("Authorization", "Bearer " + chefToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ingredients\":[{\"ingredientId\":\"" + ingId + "\",\"quantity\":0}]}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/v1/kitchen/dishes/{id}/ingredients", dishId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ingredients\":[]}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void submitDishForReviewReturnsPendingReviewOrStructured422() throws Exception {
        UUID dishId = UUID.randomUUID();
        KitchenDishDetailDto pending = new KitchenDishDetailDto(
                dishId, "Milanesa", "Al horno", DishStatus.PENDING_REVIEW,
                "/api/v1/media/dishes/" + UUID.randomUUID(), List.of(), Instant.now(), Instant.now()
        );
        when(kitchenDishService.submitDishForReview(establishmentId, dishId)).thenReturn(pending);

        mockMvc.perform(post("/api/v1/kitchen/dishes/{id}/submit", dishId)
                        .header("Authorization", "Bearer " + chefToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING_REVIEW"));

        UUID incompleteId = UUID.randomUUID();
        when(kitchenDishService.submitDishForReview(establishmentId, incompleteId))
                .thenThrow(new ApiException(
                        HttpStatus.UNPROCESSABLE_ENTITY,
                        "DISH_INCOMPLETE_FOR_REVIEW",
                        "Completa los requisitos pendientes antes de enviar el plato a revisión.",
                        Map.of("photo", "Debes subir una foto del plato antes de enviarlo a revisión.")
                ));

        mockMvc.perform(post("/api/v1/kitchen/dishes/{id}/submit", incompleteId)
                        .header("Authorization", "Bearer " + chefToken))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("DISH_INCOMPLETE_FOR_REVIEW"))
                .andExpect(jsonPath("$.fieldErrors.photo").isNotEmpty());

        mockMvc.perform(post("/api/v1/kitchen/dishes/{id}/submit", dishId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());
    }
}
