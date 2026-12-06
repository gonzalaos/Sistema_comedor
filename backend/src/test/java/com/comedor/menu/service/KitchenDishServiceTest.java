package com.comedor.menu.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.comedor.inventory.model.Ingredient;
import com.comedor.inventory.model.IngredientBatch;
import com.comedor.inventory.model.IngredientStatus;
import com.comedor.inventory.model.IngredientUnit;
import com.comedor.inventory.repository.IngredientBatchRepository;
import com.comedor.inventory.repository.IngredientRepository;
import com.comedor.menu.dto.CreateDishRequest;
import com.comedor.menu.dto.KitchenDishDetailDto;
import com.comedor.menu.dto.KitchenDishSummaryDto;
import com.comedor.menu.dto.RecipeIngredientInput;
import com.comedor.menu.dto.ReplaceDishIngredientsRequest;
import com.comedor.menu.dto.UpdateDishRequest;
import com.comedor.menu.model.Dish;
import com.comedor.menu.model.DishIngredient;
import com.comedor.menu.model.DishStatus;
import com.comedor.menu.repository.DishIngredientRepository;
import com.comedor.menu.repository.DishRepository;
import com.comedor.shared.exception.ApiException;
import com.comedor.shared.storage.DishImageValidator;
import com.comedor.shared.storage.ImageStorageService;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;

@ExtendWith(MockitoExtension.class)
class KitchenDishServiceTest {

    @Mock
    private DishRepository dishRepository;

    @Mock
    private DishIngredientRepository dishIngredientRepository;

    @Mock
    private IngredientRepository ingredientRepository;

    @Mock
    private IngredientBatchRepository ingredientBatchRepository;

    @Mock
    private DishImageValidator dishImageValidator;

    @Mock
    private ImageStorageService imageStorageService;

    @InjectMocks
    private KitchenDishService kitchenDishService;

    private UUID establishmentId;

    @BeforeEach
    void setUp() {
        establishmentId = UUID.randomUUID();
    }

    @Test
    void createDishTrimsFieldsAndSavesDraft() {
        when(dishRepository.existsByEstablishmentIdAndNormalizedName(establishmentId, "Milanesa con puré"))
                .thenReturn(false);
        when(dishRepository.save(any(Dish.class))).thenAnswer(inv -> inv.getArgument(0));

        KitchenDishDetailDto result = kitchenDishService.createDish(
                establishmentId,
                new CreateDishRequest("  Milanesa con puré  ", "  Milanesa al horno con puré.  ")
        );

        assertNotNull(result.id());
        assertEquals("Milanesa con puré", result.name());
        assertEquals("Milanesa al horno con puré.", result.description());
        assertEquals(DishStatus.DRAFT, result.status());
        assertNull(result.photoUrl());
        assertTrue(result.ingredients().isEmpty());
    }

    @Test
    void createDishRejectsDuplicateNameCaseInsensitively() {
        when(dishRepository.existsByEstablishmentIdAndNormalizedName(establishmentId, "milanesa"))
                .thenReturn(true);

        ApiException ex = assertThrows(
                ApiException.class,
                () -> kitchenDishService.createDish(
                        establishmentId,
                        new CreateDishRequest(" milanesa ", "Descripción válida")
                )
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertEquals("DISH_NAME_ALREADY_EXISTS", ex.getCode());
        verify(dishRepository, never()).save(any());
    }

    @Test
    void updateDishUpdatesDraftAndBlocksPendingReview() {
        UUID dishId = UUID.randomUUID();
        Dish draft = new Dish(dishId, establishmentId, "Milanesa", "Descripción vieja");
        when(dishRepository.findByIdAndEstablishmentId(dishId, establishmentId)).thenReturn(Optional.of(draft));
        when(dishRepository.existsByEstablishmentIdAndNormalizedNameExcludingId(
                establishmentId, "Milanesa napolitana", dishId
        )).thenReturn(false);
        when(dishRepository.save(any(Dish.class))).thenAnswer(inv -> inv.getArgument(0));
        when(dishIngredientRepository.findByDishId(dishId)).thenReturn(List.of());

        KitchenDishDetailDto updated = kitchenDishService.updateDish(
                establishmentId,
                dishId,
                new UpdateDishRequest("  Milanesa napolitana ", " Con salsa y queso ")
        );

        assertEquals("Milanesa napolitana", updated.name());
        assertEquals("Con salsa y queso", updated.description());

        draft.submitForReview();
        ApiException lockedEx = assertThrows(
                ApiException.class,
                () -> kitchenDishService.updateDish(
                        establishmentId,
                        dishId,
                        new UpdateDishRequest("Otro nombre", "Otra descripción")
                )
        );
        assertEquals(HttpStatus.CONFLICT, lockedEx.getStatus());
        assertEquals("DISH_NOT_EDITABLE", lockedEx.getCode());
    }

    @Test
    void uploadDishPhotoStoresNewImageDeletesPreviousAndBlocksPendingReview() {
        UUID dishId = UUID.randomUUID();
        UUID oldImageId = UUID.randomUUID();
        UUID newImageId = UUID.randomUUID();
        Dish draft = new Dish(dishId, establishmentId, "Empanadas", "De carne cortada a cuchillo");
        draft.setPhotoImageId(oldImageId);

        MockMultipartFile file = new MockMultipartFile("file", "dish.jpg", "image/jpeg", new byte[]{1, 2, 3});
        when(dishRepository.findByIdAndEstablishmentId(dishId, establishmentId)).thenReturn(Optional.of(draft));
        when(dishImageValidator.validate(file))
                .thenReturn(new DishImageValidator.ValidatedImage("image/jpeg", new byte[]{1, 2, 3}));
        when(imageStorageService.store(any(byte[].class), any(String.class))).thenReturn(newImageId);
        when(dishRepository.save(any(Dish.class))).thenAnswer(inv -> inv.getArgument(0));
        when(dishIngredientRepository.findByDishId(dishId)).thenReturn(List.of());

        KitchenDishDetailDto result = kitchenDishService.uploadDishPhoto(establishmentId, dishId, file);

        assertEquals("/api/v1/media/dishes/" + newImageId, result.photoUrl());
        verify(imageStorageService).delete(oldImageId);

        draft.submitForReview();
        ApiException lockedEx = assertThrows(
                ApiException.class,
                () -> kitchenDishService.uploadDishPhoto(establishmentId, dishId, file)
        );
        assertEquals(HttpStatus.CONFLICT, lockedEx.getStatus());
        assertEquals("DISH_NOT_EDITABLE", lockedEx.getCode());
    }

    @Test
    void deleteDishRemovesDraftAndStoredImageAndBlocksPendingReview() {
        UUID dishId = UUID.randomUUID();
        UUID photoId = UUID.randomUUID();
        Dish draft = new Dish(dishId, establishmentId, "Sopa", "Sopa crema");
        draft.setPhotoImageId(photoId);

        when(dishRepository.findByIdAndEstablishmentId(dishId, establishmentId)).thenReturn(Optional.of(draft));

        kitchenDishService.deleteDish(establishmentId, dishId);

        verify(dishRepository).delete(draft);
        verify(imageStorageService).delete(photoId);

        draft.submitForReview();
        ApiException lockedEx = assertThrows(
                ApiException.class,
                () -> kitchenDishService.deleteDish(establishmentId, dishId)
        );
        assertEquals(HttpStatus.CONFLICT, lockedEx.getStatus());
        assertEquals("DISH_NOT_EDITABLE", lockedEx.getCode());
    }

    @Test
    void getDishDetailThrowsNotFoundForCrossEstablishmentDish() {
        UUID dishId = UUID.randomUUID();
        when(dishRepository.findByIdAndEstablishmentId(dishId, establishmentId)).thenReturn(Optional.empty());

        ApiException ex = assertThrows(
                ApiException.class,
                () -> kitchenDishService.getDishDetail(establishmentId, dishId)
        );

        assertEquals(HttpStatus.NOT_FOUND, ex.getStatus());
        assertEquals("DISH_NOT_FOUND", ex.getCode());
    }

    @Test
    void listDishesFiltersByStatusAndSearchAndComputesAvailabilityFlags() {
        UUID dish1Id = UUID.randomUUID();
        UUID dish2Id = UUID.randomUUID();
        Dish d1 = new Dish(dish1Id, establishmentId, "Milanesa clásica", "Al horno");
        Dish d2 = new Dish(dish2Id, establishmentId, "Ensalada César", "Fresca");

        UUID ingId = UUID.randomUUID();
        Ingredient ing = new Ingredient(ingId, establishmentId, "Papa", IngredientUnit.KILOGRAM, IngredientStatus.ACTIVE);
        DishIngredient line = new DishIngredient(UUID.randomUUID(), dish1Id, ingId, new BigDecimal("0.300"));

        when(dishRepository.findByEstablishmentIdAndStatusOrderByUpdatedAtDesc(establishmentId, DishStatus.DRAFT))
                .thenReturn(List.of(d1, d2));
        when(dishIngredientRepository.findByDishIdIn(List.of(dish1Id))).thenReturn(List.of(line));
        when(ingredientRepository.findAllById(any())).thenReturn(List.of(ing));
        when(ingredientBatchRepository.findByIngredientIdInOrderByCreatedAtAscIdAsc(any())).thenReturn(List.of());

        List<KitchenDishSummaryDto> results = kitchenDishService.listDishes(
                establishmentId, DishStatus.DRAFT, "mila"
        );

        assertEquals(1, results.size());
        KitchenDishSummaryDto summary = results.get(0);
        assertEquals("Milanesa clásica", summary.name());
        assertEquals(1, summary.ingredientCount());
        assertFalse(summary.hasDiscontinuedIngredients());
        assertTrue(summary.hasOutOfStockIngredients());
    }

    @Test
    void replaceDishIngredientsReplacesAtomicallyWithActiveIngredientsAndZeroStockFlag() {
        UUID dishId = UUID.randomUUID();
        Dish draft = new Dish(dishId, establishmentId, "Milanesa", "Al horno");
        UUID ing1Id = UUID.randomUUID();
        UUID ing2Id = UUID.randomUUID();
        Ingredient ing1 = new Ingredient(ing1Id, establishmentId, "Carne", IngredientUnit.KILOGRAM, IngredientStatus.ACTIVE);
        Ingredient ing2 = new Ingredient(ing2Id, establishmentId, "Papa", IngredientUnit.KILOGRAM, IngredientStatus.ACTIVE);

        when(dishRepository.findByIdAndEstablishmentId(dishId, establishmentId)).thenReturn(Optional.of(draft));
        when(ingredientRepository.findByIdAndEstablishmentId(ing1Id, establishmentId)).thenReturn(Optional.of(ing1));
        when(ingredientRepository.findByIdAndEstablishmentId(ing2Id, establishmentId)).thenReturn(Optional.of(ing2));
        when(dishRepository.save(any(Dish.class))).thenAnswer(inv -> inv.getArgument(0));
        when(dishIngredientRepository.findByDishId(dishId)).thenReturn(List.of(
                new DishIngredient(UUID.randomUUID(), dishId, ing1Id, new BigDecimal("0.250")),
                new DishIngredient(UUID.randomUUID(), dishId, ing2Id, new BigDecimal("0.300"))
        ));
        when(ingredientRepository.findAllById(any())).thenReturn(List.of(ing1, ing2));
        when(ingredientBatchRepository.findByIngredientIdInOrderByCreatedAtAscIdAsc(any())).thenReturn(List.of(
                new IngredientBatch(UUID.randomUUID(), ing1Id, new BigDecimal("5.000"), new BigDecimal("5.000"), new BigDecimal("1000.00"), Instant.now())
        ));

        KitchenDishDetailDto result = kitchenDishService.replaceDishIngredients(
                establishmentId,
                dishId,
                new ReplaceDishIngredientsRequest(List.of(
                        new RecipeIngredientInput(ing1Id, new BigDecimal("0.250")),
                        new RecipeIngredientInput(ing2Id, new BigDecimal("0.300"))
                ))
        );

        verify(dishIngredientRepository).deleteByDishId(dishId);
        verify(dishIngredientRepository).flush();
        verify(dishIngredientRepository).saveAll(any());
        assertEquals(2, result.ingredients().size());
        assertEquals("Carne", result.ingredients().get(0).ingredientName());
        assertFalse(result.ingredients().get(0).outOfStock());
        assertEquals("Papa", result.ingredients().get(1).ingredientName());
        assertTrue(result.ingredients().get(1).outOfStock());
    }

    @Test
    void replaceDishIngredientsRejectsDuplicatesDiscontinuedAndPendingReview() {
        UUID dishId = UUID.randomUUID();
        Dish draft = new Dish(dishId, establishmentId, "Milanesa", "Al horno");
        UUID ingId = UUID.randomUUID();
        Ingredient discontinued = new Ingredient(ingId, establishmentId, "Tomate", IngredientUnit.KILOGRAM, IngredientStatus.DISCONTINUED);

        when(dishRepository.findByIdAndEstablishmentId(dishId, establishmentId)).thenReturn(Optional.of(draft));

        ApiException dupEx = assertThrows(
                ApiException.class,
                () -> kitchenDishService.replaceDishIngredients(
                        establishmentId,
                        dishId,
                        new ReplaceDishIngredientsRequest(List.of(
                                new RecipeIngredientInput(ingId, new BigDecimal("0.100")),
                                new RecipeIngredientInput(ingId, new BigDecimal("0.200"))
                        ))
                )
        );
        assertEquals(HttpStatus.BAD_REQUEST, dupEx.getStatus());
        assertEquals("DUPLICATE_RECIPE_INGREDIENT", dupEx.getCode());

        when(ingredientRepository.findByIdAndEstablishmentId(ingId, establishmentId)).thenReturn(Optional.of(discontinued));
        ApiException discEx = assertThrows(
                ApiException.class,
                () -> kitchenDishService.replaceDishIngredients(
                        establishmentId,
                        dishId,
                        new ReplaceDishIngredientsRequest(List.of(
                                new RecipeIngredientInput(ingId, new BigDecimal("0.100"))
                        ))
                )
        );
        assertEquals(HttpStatus.BAD_REQUEST, discEx.getStatus());
        assertEquals("INGREDIENT_DISCONTINUED", discEx.getCode());

        draft.submitForReview();
        ApiException lockedEx = assertThrows(
                ApiException.class,
                () -> kitchenDishService.replaceDishIngredients(
                        establishmentId,
                        dishId,
                        new ReplaceDishIngredientsRequest(List.of())
                )
        );
        assertEquals(HttpStatus.CONFLICT, lockedEx.getStatus());
        assertEquals("DISH_NOT_EDITABLE", lockedEx.getCode());
    }

    @Test
    void submitDishForReviewTransitionsValidDraftToPendingReview() {
        UUID dishId = UUID.randomUUID();
        UUID photoId = UUID.randomUUID();
        UUID ingId = UUID.randomUUID();
        Dish draft = new Dish(dishId, establishmentId, "Milanesa", "Al horno");
        draft.setPhotoImageId(photoId);

        Ingredient activeIng = new Ingredient(ingId, establishmentId, "Carne", IngredientUnit.KILOGRAM, IngredientStatus.ACTIVE);
        DishIngredient line = new DishIngredient(UUID.randomUUID(), dishId, ingId, new BigDecimal("0.250"));

        when(dishRepository.findByIdAndEstablishmentId(dishId, establishmentId)).thenReturn(Optional.of(draft));
        when(dishIngredientRepository.findByDishId(dishId)).thenReturn(List.of(line));
        when(ingredientRepository.findAllById(any())).thenReturn(List.of(activeIng));
        when(dishRepository.save(any(Dish.class))).thenAnswer(inv -> inv.getArgument(0));
        when(ingredientBatchRepository.findByIngredientIdInOrderByCreatedAtAscIdAsc(any())).thenReturn(List.of());

        KitchenDishDetailDto submitted = kitchenDishService.submitDishForReview(establishmentId, dishId);

        assertEquals(DishStatus.PENDING_REVIEW, submitted.status());
    }

    @Test
    void submitDishForReviewAggregatesMissingPhotoIngredientsAndDiscontinuedErrors() {
        UUID dishId = UUID.randomUUID();
        Dish incomplete = new Dish(dishId, establishmentId, "Sopa", "Sin foto ni ingredientes");
        when(dishRepository.findByIdAndEstablishmentId(dishId, establishmentId)).thenReturn(Optional.of(incomplete));
        when(dishIngredientRepository.findByDishId(dishId)).thenReturn(List.of());

        ApiException ex = assertThrows(
                ApiException.class,
                () -> kitchenDishService.submitDishForReview(establishmentId, dishId)
        );

        assertEquals(HttpStatus.UNPROCESSABLE_ENTITY, ex.getStatus());
        assertEquals("DISH_INCOMPLETE_FOR_REVIEW", ex.getCode());
        assertNotNull(ex.getFieldErrors().get("photo"));
        assertNotNull(ex.getFieldErrors().get("ingredients"));

        UUID ingId = UUID.randomUUID();
        incomplete.setPhotoImageId(UUID.randomUUID());
        Ingredient discontinued = new Ingredient(ingId, establishmentId, "Tomate", IngredientUnit.KILOGRAM, IngredientStatus.DISCONTINUED);
        DishIngredient line = new DishIngredient(UUID.randomUUID(), dishId, ingId, new BigDecimal("0.100"));
        when(dishIngredientRepository.findByDishId(dishId)).thenReturn(List.of(line));
        when(ingredientRepository.findAllById(any())).thenReturn(List.of(discontinued));

        ApiException discEx = assertThrows(
                ApiException.class,
                () -> kitchenDishService.submitDishForReview(establishmentId, dishId)
        );
        assertEquals(HttpStatus.UNPROCESSABLE_ENTITY, discEx.getStatus());
        assertTrue(discEx.getFieldErrors().get("discontinuedIngredients").contains("Tomate"));

        incomplete.submitForReview();
        ApiException repeatEx = assertThrows(
                ApiException.class,
                () -> kitchenDishService.submitDishForReview(establishmentId, dishId)
        );
        assertEquals(HttpStatus.CONFLICT, repeatEx.getStatus());
        assertEquals("DISH_NOT_EDITABLE", repeatEx.getCode());
    }
}
