package com.comedor.menu.service;

import com.comedor.inventory.model.Ingredient;
import com.comedor.inventory.model.IngredientBatch;
import com.comedor.inventory.model.IngredientStatus;
import com.comedor.inventory.model.IngredientUnit;
import com.comedor.inventory.repository.IngredientBatchRepository;
import com.comedor.inventory.repository.IngredientRepository;
import com.comedor.menu.dto.CreateDishRequest;
import com.comedor.menu.dto.KitchenDishDetailDto;
import com.comedor.menu.dto.KitchenDishIngredientDto;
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
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class KitchenDishService {

    private static final String MEDIA_URL_PREFIX = "/api/v1/media/dishes/";

    private final DishRepository dishRepository;
    private final DishIngredientRepository dishIngredientRepository;
    private final IngredientRepository ingredientRepository;
    private final IngredientBatchRepository ingredientBatchRepository;
    private final DishImageValidator dishImageValidator;
    private final ImageStorageService imageStorageService;

    public KitchenDishService(
            DishRepository dishRepository,
            DishIngredientRepository dishIngredientRepository,
            IngredientRepository ingredientRepository,
            IngredientBatchRepository ingredientBatchRepository,
            DishImageValidator dishImageValidator,
            ImageStorageService imageStorageService
    ) {
        this.dishRepository = dishRepository;
        this.dishIngredientRepository = dishIngredientRepository;
        this.ingredientRepository = ingredientRepository;
        this.ingredientBatchRepository = ingredientBatchRepository;
        this.dishImageValidator = dishImageValidator;
        this.imageStorageService = imageStorageService;
    }

    @Transactional(readOnly = true)
    public List<KitchenDishSummaryDto> listDishes(UUID establishmentId, DishStatus status, String search) {
        List<Dish> dishes = status != null
                ? dishRepository.findByEstablishmentIdAndStatusOrderByUpdatedAtDesc(establishmentId, status)
                : dishRepository.findByEstablishmentIdOrderByUpdatedAtDesc(establishmentId);

        String normalizedSearch = search != null ? search.trim().toLowerCase(Locale.ROOT) : "";
        List<Dish> filtered = dishes.stream()
                .filter(d -> normalizedSearch.isEmpty()
                        || d.getName().toLowerCase(Locale.ROOT).contains(normalizedSearch))
                .toList();

        if (filtered.isEmpty()) {
            return List.of();
        }

        List<UUID> dishIds = filtered.stream().map(Dish::getId).toList();
        List<DishIngredient> allLines = dishIngredientRepository.findByDishIdIn(dishIds);
        Map<UUID, List<DishIngredient>> linesByDish = allLines.stream()
                .collect(Collectors.groupingBy(DishIngredient::getDishId));

        Set<UUID> ingredientIds = allLines.stream()
                .map(DishIngredient::getIngredientId)
                .collect(Collectors.toSet());

        Map<UUID, Ingredient> ingredientsById = new HashMap<>();
        Map<UUID, BigDecimal> stockByIngredient = new HashMap<>();
        if (!ingredientIds.isEmpty()) {
            for (Ingredient ing : ingredientRepository.findAllById(ingredientIds)) {
                ingredientsById.put(ing.getId(), ing);
            }
            stockByIngredient = computeStockByIngredient(ingredientIds);
        }

        List<KitchenDishSummaryDto> summaries = new ArrayList<>();
        for (Dish dish : filtered) {
            List<DishIngredient> lines = linesByDish.getOrDefault(dish.getId(), List.of());
            boolean hasDiscontinued = false;
            boolean hasOutOfStock = false;
            for (DishIngredient line : lines) {
                Ingredient ing = ingredientsById.get(line.getIngredientId());
                if (ing == null || ing.getStatus() == IngredientStatus.DISCONTINUED) {
                    hasDiscontinued = true;
                } else {
                    BigDecimal stock = stockByIngredient.getOrDefault(ing.getId(), BigDecimal.ZERO);
                    if (stock.compareTo(BigDecimal.ZERO) <= 0) {
                        hasOutOfStock = true;
                    }
                }
            }
            summaries.add(new KitchenDishSummaryDto(
                    dish.getId(),
                    dish.getName(),
                    dish.getDescription(),
                    dish.getStatus(),
                    toPhotoUrl(dish.getPhotoImageId()),
                    lines.size(),
                    hasDiscontinued,
                    hasOutOfStock,
                    dish.getUpdatedAt()
            ));
        }
        return summaries;
    }

    @Transactional(readOnly = true)
    public KitchenDishDetailDto getDishDetail(UUID establishmentId, UUID dishId) {
        Dish dish = requireEstablishmentDish(establishmentId, dishId);
        return toDetailDto(dish);
    }

    @Transactional
    public KitchenDishDetailDto createDish(UUID establishmentId, CreateDishRequest request) {
        String trimmedName = request.name().trim();
        String trimmedDescription = request.description().trim();

        if (dishRepository.existsByEstablishmentIdAndNormalizedName(establishmentId, trimmedName)) {
            throw ApiException.conflict(
                    "DISH_NAME_ALREADY_EXISTS",
                    "Ya existe un plato con ese nombre en este establecimiento."
            );
        }

        Dish dish = new Dish(UUID.randomUUID(), establishmentId, trimmedName, trimmedDescription);
        Dish saved = dishRepository.save(dish);
        return new KitchenDishDetailDto(
                saved.getId(),
                saved.getName(),
                saved.getDescription(),
                saved.getStatus(),
                toPhotoUrl(saved.getPhotoImageId()),
                List.of(),
                saved.getCreatedAt(),
                saved.getUpdatedAt()
        );
    }

    @Transactional
    public KitchenDishDetailDto updateDish(UUID establishmentId, UUID dishId, UpdateDishRequest request) {
        Dish dish = requireEstablishmentDish(establishmentId, dishId);
        requireEditableDraft(dish, "Este plato ya fue enviado a revisión y es de solo lectura.");

        String trimmedName = request.name().trim();
        String trimmedDescription = request.description().trim();

        if (dishRepository.existsByEstablishmentIdAndNormalizedNameExcludingId(establishmentId, trimmedName, dishId)) {
            throw ApiException.conflict(
                    "DISH_NAME_ALREADY_EXISTS",
                    "Ya existe un plato con ese nombre en este establecimiento."
            );
        }

        dish.setName(trimmedName);
        dish.setDescription(trimmedDescription);
        dish.touchUpdatedAt();
        Dish saved = dishRepository.save(dish);
        return toDetailDto(saved);
    }

    @Transactional
    public KitchenDishDetailDto uploadDishPhoto(UUID establishmentId, UUID dishId, MultipartFile file) {
        Dish dish = requireEstablishmentDish(establishmentId, dishId);
        requireEditableDraft(dish, "Este plato ya fue enviado a revisión y es de solo lectura.");

        DishImageValidator.ValidatedImage validated = dishImageValidator.validate(file);
        UUID previousPhotoId = dish.getPhotoImageId();
        UUID newPhotoId = imageStorageService.store(validated.data(), validated.contentType());

        dish.setPhotoImageId(newPhotoId);
        dish.touchUpdatedAt();
        Dish saved = dishRepository.save(dish);

        if (previousPhotoId != null) {
            imageStorageService.delete(previousPhotoId);
        }

        return toDetailDto(saved);
    }

    @Transactional
    public void deleteDish(UUID establishmentId, UUID dishId) {
        Dish dish = requireEstablishmentDish(establishmentId, dishId);
        requireEditableDraft(dish, "No puedes eliminar un plato que ya fue enviado a revisión.");

        UUID photoId = dish.getPhotoImageId();
        dishRepository.delete(dish);
        if (photoId != null) {
            imageStorageService.delete(photoId);
        }
    }

    @Transactional
    public KitchenDishDetailDto replaceDishIngredients(
            UUID establishmentId,
            UUID dishId,
            ReplaceDishIngredientsRequest request
    ) {
        Dish dish = requireEstablishmentDish(establishmentId, dishId);
        requireEditableDraft(dish, "Este plato ya fue enviado a revisión y es de solo lectura.");

        List<RecipeIngredientInput> inputs = request.ingredients() != null ? request.ingredients() : List.of();
        Set<UUID> seenIngredientIds = new HashSet<>();
        List<DishIngredient> newLines = new ArrayList<>();

        for (RecipeIngredientInput input : inputs) {
            if (input.ingredientId() == null) {
                throw ApiException.badRequest("VALIDATION_ERROR", "El ingrediente es obligatorio.");
            }
            if (!seenIngredientIds.add(input.ingredientId())) {
                throw ApiException.badRequest(
                        "DUPLICATE_RECIPE_INGREDIENT",
                        "No puedes agregar el mismo ingrediente más de una vez en la receta."
                );
            }
            if (input.quantity() == null || input.quantity().compareTo(BigDecimal.ZERO) <= 0) {
                throw ApiException.badRequest(
                        "VALIDATION_ERROR",
                        "La cantidad por porción debe ser mayor a cero."
                );
            }
            if (input.quantity().stripTrailingZeros().scale() > 3) {
                throw ApiException.badRequest(
                        "VALIDATION_ERROR",
                        "La cantidad admite hasta 3 decimales."
                );
            }
        }

        for (RecipeIngredientInput input : inputs) {
            Ingredient ingredient = ingredientRepository
                    .findByIdAndEstablishmentId(input.ingredientId(), establishmentId)
                    .orElseThrow(() -> ApiException.notFound(
                            "INGREDIENT_NOT_FOUND",
                            "No encontramos el ingrediente seleccionado en tu establecimiento."
                    ));

            if (ingredient.getStatus() != IngredientStatus.ACTIVE) {
                throw ApiException.badRequest(
                        "INGREDIENT_DISCONTINUED",
                        "No puedes asignar ingredientes discontinuados a la receta."
                );
            }

            newLines.add(new DishIngredient(UUID.randomUUID(), dishId, ingredient.getId(), input.quantity()));
        }

        dishIngredientRepository.deleteByDishId(dishId);
        dishIngredientRepository.flush();
        if (!newLines.isEmpty()) {
            dishIngredientRepository.saveAll(newLines);
        }

        dish.touchUpdatedAt();
        Dish saved = dishRepository.save(dish);
        return toDetailDto(saved);
    }

    @Transactional
    public KitchenDishDetailDto submitDishForReview(UUID establishmentId, UUID dishId) {
        Dish dish = requireEstablishmentDish(establishmentId, dishId);
        requireEditableDraft(dish, "Este plato ya fue enviado a revisión.");

        Map<String, String> fieldErrors = new LinkedHashMap<>();

        if (dish.getName() == null || dish.getName().trim().isEmpty()) {
            fieldErrors.put("name", "El nombre del plato es obligatorio.");
        }
        if (dish.getDescription() == null || dish.getDescription().trim().isEmpty()) {
            fieldErrors.put("description", "La descripción del plato es obligatoria.");
        }
        if (dish.getPhotoImageId() == null) {
            fieldErrors.put("photo", "Debes subir una foto del plato antes de enviarlo a revisión.");
        }

        List<DishIngredient> lines = dishIngredientRepository.findByDishId(dishId);
        if (lines.isEmpty()) {
            fieldErrors.put("ingredients", "Debes asignar al menos un ingrediente a la receta.");
        } else {
            Set<UUID> ingredientIds = lines.stream()
                    .map(DishIngredient::getIngredientId)
                    .collect(Collectors.toSet());
            Map<UUID, Ingredient> ingredientsById = new HashMap<>();
            for (Ingredient ing : ingredientRepository.findAllById(ingredientIds)) {
                ingredientsById.put(ing.getId(), ing);
            }

            List<String> discontinuedNames = new ArrayList<>();
            for (DishIngredient line : lines) {
                Ingredient ing = ingredientsById.get(line.getIngredientId());
                if (ing == null || ing.getStatus() == IngredientStatus.DISCONTINUED) {
                    discontinuedNames.add(ing != null ? ing.getName() : "Ingrediente eliminado");
                }
            }

            if (!discontinuedNames.isEmpty()) {
                fieldErrors.put(
                        "discontinuedIngredients",
                        "Quita o reemplaza los ingredientes discontinuados: " + String.join(", ", discontinuedNames) + "."
                );
            }
        }

        if (!fieldErrors.isEmpty()) {
            throw new ApiException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "DISH_INCOMPLETE_FOR_REVIEW",
                    "Completa los requisitos pendientes antes de enviar el plato a revisión.",
                    fieldErrors
            );
        }

        dish.submitForReview();
        Dish saved = dishRepository.save(dish);
        return toDetailDto(saved);
    }

    protected Dish requireEstablishmentDish(UUID establishmentId, UUID dishId) {
        return dishRepository.findByIdAndEstablishmentId(dishId, establishmentId)
                .orElseThrow(() -> ApiException.notFound(
                        "DISH_NOT_FOUND",
                        "No encontramos el plato solicitado en tu establecimiento."
                ));
    }

    protected void requireEditableDraft(Dish dish, String message) {
        if (!dish.isDraft()) {
            throw ApiException.conflict("DISH_NOT_EDITABLE", message);
        }
    }

    protected KitchenDishDetailDto toDetailDto(Dish dish) {
        List<DishIngredient> lines = dishIngredientRepository.findByDishId(dish.getId());
        List<KitchenDishIngredientDto> ingredientDtos = List.of();

        if (!lines.isEmpty()) {
            Set<UUID> ingredientIds = lines.stream()
                    .map(DishIngredient::getIngredientId)
                    .collect(Collectors.toSet());
            Map<UUID, Ingredient> ingredientsById = new HashMap<>();
            for (Ingredient ing : ingredientRepository.findAllById(ingredientIds)) {
                ingredientsById.put(ing.getId(), ing);
            }
            Map<UUID, BigDecimal> stockByIngredient = computeStockByIngredient(ingredientIds);

            ingredientDtos = lines.stream()
                    .map(line -> {
                        Ingredient ing = ingredientsById.get(line.getIngredientId());
                        String ingName = ing != null ? ing.getName() : "Ingrediente eliminado";
                        IngredientUnit unit = ing != null ? ing.getUnit() : IngredientUnit.UNIT;
                        IngredientStatus ingStatus = ing != null ? ing.getStatus() : IngredientStatus.DISCONTINUED;
                        BigDecimal totalStock = stockByIngredient.getOrDefault(line.getIngredientId(), BigDecimal.ZERO);
                        boolean outOfStock = totalStock.compareTo(BigDecimal.ZERO) <= 0;
                        return new KitchenDishIngredientDto(
                                line.getIngredientId(),
                                ingName,
                                unit,
                                formatUnitLabel(unit),
                                line.getQuantity(),
                                ingStatus,
                                totalStock,
                                outOfStock
                        );
                    })
                    .sorted(Comparator.comparing(KitchenDishIngredientDto::ingredientName, String.CASE_INSENSITIVE_ORDER))
                    .toList();
        }

        return new KitchenDishDetailDto(
                dish.getId(),
                dish.getName(),
                dish.getDescription(),
                dish.getStatus(),
                toPhotoUrl(dish.getPhotoImageId()),
                ingredientDtos,
                dish.getCreatedAt(),
                dish.getUpdatedAt()
        );
    }

    private Map<UUID, BigDecimal> computeStockByIngredient(Set<UUID> ingredientIds) {
        Map<UUID, BigDecimal> totals = new HashMap<>();
        List<IngredientBatch> batches = ingredientBatchRepository
                .findByIngredientIdInOrderByCreatedAtAscIdAsc(ingredientIds);
        for (IngredientBatch batch : batches) {
            totals.merge(batch.getIngredientId(), batch.getRemainingQuantity(), BigDecimal::add);
        }
        return totals;
    }

    private String toPhotoUrl(UUID photoImageId) {
        return photoImageId != null ? MEDIA_URL_PREFIX + photoImageId : null;
    }

    private String formatUnitLabel(IngredientUnit unit) {
        return switch (unit) {
            case GRAM -> "g";
            case KILOGRAM -> "kg";
            case MILLILITER -> "ml";
            case LITER -> "l";
            case UNIT -> "unidad";
        };
    }
}
