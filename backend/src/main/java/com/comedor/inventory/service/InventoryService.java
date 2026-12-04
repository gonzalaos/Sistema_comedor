package com.comedor.inventory.service;

import com.comedor.inventory.dto.AddIngredientBatchRequest;
import com.comedor.inventory.dto.AdjustIngredientStockRequest;
import com.comedor.inventory.dto.AdminIngredientDto;
import com.comedor.inventory.dto.CreateIngredientRequest;
import com.comedor.inventory.dto.IngredientBatchDto;
import com.comedor.inventory.dto.KitchenIngredientDto;
import com.comedor.inventory.dto.UpdateIngredientRequest;
import com.comedor.inventory.model.Ingredient;
import com.comedor.inventory.model.IngredientBatch;
import com.comedor.inventory.model.IngredientStatus;
import com.comedor.inventory.model.IngredientStockChangedEvent;
import com.comedor.inventory.repository.IngredientBatchRepository;
import com.comedor.inventory.repository.IngredientRepository;
import com.comedor.shared.exception.ApiException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InventoryService {

    private static final BigDecimal ZERO_STOCK = new BigDecimal("0.000");

    private final IngredientRepository ingredientRepository;
    private final IngredientBatchRepository batchRepository;
    private final ApplicationEventPublisher eventPublisher;

    public InventoryService(
            IngredientRepository ingredientRepository,
            IngredientBatchRepository batchRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.ingredientRepository = ingredientRepository;
        this.batchRepository = batchRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public List<AdminIngredientDto> listAdminIngredients(
            UUID establishmentId,
            String statusFilter,
            String searchQuery
    ) {
        UUID validEstablishmentId = requireEstablishmentId(establishmentId);
        List<Ingredient> ingredients = findIngredientsByStatus(validEstablishmentId, statusFilter);

        List<Ingredient> filtered = filterByNameQuery(ingredients, searchQuery);
        if (filtered.isEmpty()) {
            return List.of();
        }

        Map<UUID, List<IngredientBatch>> batchesByIngredient = groupBatchesByIngredient(filtered);

        return filtered.stream()
                .map(ingredient -> toAdminDto(
                        ingredient,
                        batchesByIngredient.getOrDefault(ingredient.getId(), List.of())
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<KitchenIngredientDto> listKitchenIngredients(UUID establishmentId, String searchQuery) {
        UUID validEstablishmentId = requireEstablishmentId(establishmentId);
        List<Ingredient> activeIngredients = ingredientRepository.findByEstablishmentIdAndStatusOrderByNameAsc(
                validEstablishmentId,
                IngredientStatus.ACTIVE
        );
        List<Ingredient> filtered = filterByNameQuery(activeIngredients, searchQuery);
        if (filtered.isEmpty()) {
            return List.of();
        }

        Map<UUID, List<IngredientBatch>> batchesByIngredient = groupBatchesByIngredient(filtered);
        return filtered.stream()
                .map(ingredient -> new KitchenIngredientDto(
                        ingredient.getId(),
                        ingredient.getName(),
                        ingredient.getUnit(),
                        sumRemainingStock(batchesByIngredient.getOrDefault(ingredient.getId(), List.of()))
                ))
                .toList();
    }

    private static List<Ingredient> filterByNameQuery(List<Ingredient> ingredients, String searchQuery) {
        String normalizedQuery = searchQuery == null ? "" : searchQuery.trim().toLowerCase(Locale.ROOT);
        if (normalizedQuery.isEmpty()) {
            return ingredients;
        }
        return ingredients.stream()
                .filter(i -> i.getName().toLowerCase(Locale.ROOT).contains(normalizedQuery))
                .toList();
    }

    private Map<UUID, List<IngredientBatch>> groupBatchesByIngredient(List<Ingredient> ingredients) {
        List<UUID> ingredientIds = ingredients.stream().map(Ingredient::getId).toList();
        return batchRepository
                .findByIngredientIdInOrderByCreatedAtAscIdAsc(ingredientIds)
                .stream()
                .collect(Collectors.groupingBy(IngredientBatch::getIngredientId));
    }

    @Transactional
    public AdminIngredientDto createIngredient(UUID establishmentId, CreateIngredientRequest request) {
        UUID validEstablishmentId = requireEstablishmentId(establishmentId);
        String trimmedName = normalizeName(request.name());

        if (ingredientRepository.existsByEstablishmentIdAndNameIgnoreCase(validEstablishmentId, trimmedName)) {
            throw ApiException.conflict(
                    "INGREDIENT_NAME_DUPLICATE",
                    "Ya existe un ingrediente con ese nombre en el establecimiento."
            );
        }

        BigDecimal initialStock = normalizeQuantity(request.initialStock());
        if (initialStock.compareTo(BigDecimal.ZERO) < 0) {
            throw ApiException.badRequest(
                    "INVALID_STOCK_QUANTITY",
                    "El stock inicial no puede ser menor a cero."
            );
        }

        boolean hasInitialStock = initialStock.compareTo(BigDecimal.ZERO) > 0;
        if (hasInitialStock && (request.unitCost() == null || request.unitCost().compareTo(BigDecimal.ZERO) <= 0)) {
            throw ApiException.badRequest(
                    "INVALID_UNIT_COST",
                    "El costo unitario debe ser mayor a cero cuando el stock inicial es positivo."
            );
        }

        Ingredient ingredient = new Ingredient(
                UUID.randomUUID(),
                validEstablishmentId,
                trimmedName,
                request.unit(),
                IngredientStatus.ACTIVE
        );
        Ingredient savedIngredient = ingredientRepository.save(ingredient);

        if (!hasInitialStock) {
            return toAdminDto(savedIngredient, List.of());
        }

        IngredientBatch initialBatch = new IngredientBatch(
                UUID.randomUUID(),
                savedIngredient.getId(),
                initialStock,
                initialStock,
                request.unitCost(),
                Instant.now()
        );
        IngredientBatch savedBatch = batchRepository.save(initialBatch);

        eventPublisher.publishEvent(new IngredientStockChangedEvent(
                validEstablishmentId,
                savedIngredient.getId(),
                savedBatch.getRemainingQuantity(),
                Instant.now()
        ));

        return toAdminDto(savedIngredient, List.of(savedBatch));
    }

    @Transactional
    public AdminIngredientDto updateIngredient(
            UUID establishmentId,
            UUID ingredientId,
            UpdateIngredientRequest request
    ) {
        UUID validEstablishmentId = requireEstablishmentId(establishmentId);
        Ingredient ingredient = ingredientRepository.findByIdAndEstablishmentId(ingredientId, validEstablishmentId)
                .orElseThrow(() -> ApiException.notFound(
                        "INGREDIENT_NOT_FOUND",
                        "No se encontró el ingrediente en el establecimiento."
                ));

        String trimmedName = normalizeName(request.name());
        if (ingredientRepository.existsByEstablishmentIdAndNameIgnoreCaseAndIdNot(
                validEstablishmentId,
                trimmedName,
                ingredientId
        )) {
            throw ApiException.conflict(
                    "INGREDIENT_NAME_DUPLICATE",
                    "Ya existe otro ingrediente con ese nombre en el establecimiento."
            );
        }

        if (ingredient.getUnit() != request.unit() && batchRepository.existsByIngredientId(ingredientId)) {
            throw ApiException.conflict(
                    "INGREDIENT_UNIT_LOCKED",
                    "No se puede cambiar la unidad de medida porque el ingrediente ya tiene lotes registrados."
            );
        }

        ingredient.setName(trimmedName);
        ingredient.setUnit(request.unit());
        Ingredient saved = ingredientRepository.save(ingredient);
        List<IngredientBatch> batches = batchRepository.findByIngredientIdOrderByCreatedAtAscIdAsc(ingredientId);
        return toAdminDto(saved, batches);
    }

    @Transactional
    public AdminIngredientDto discontinueIngredient(UUID establishmentId, UUID ingredientId) {
        return updateIngredientStatus(establishmentId, ingredientId, IngredientStatus.DISCONTINUED);
    }

    @Transactional
    public AdminIngredientDto reactivateIngredient(UUID establishmentId, UUID ingredientId) {
        return updateIngredientStatus(establishmentId, ingredientId, IngredientStatus.ACTIVE);
    }

    @Transactional
    public AdminIngredientDto addIngredientBatch(
            UUID establishmentId,
            UUID ingredientId,
            AddIngredientBatchRequest request
    ) {
        UUID validEstablishmentId = requireEstablishmentId(establishmentId);
        Ingredient ingredient = requireActiveLockedIngredient(validEstablishmentId, ingredientId);

        BigDecimal quantity = normalizeQuantity(request.quantity());
        if (quantity.compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest(
                    "INVALID_BATCH_QUANTITY",
                    "La cantidad a ingresar debe ser mayor a cero."
            );
        }
        BigDecimal unitCost = requirePositiveCost(request.unitCost());

        IngredientBatch newBatch = new IngredientBatch(
                UUID.randomUUID(),
                ingredient.getId(),
                quantity,
                quantity,
                unitCost,
                Instant.now()
        );
        batchRepository.save(newBatch);

        List<IngredientBatch> allBatches = batchRepository.findByIngredientIdOrderByCreatedAtAscIdAsc(ingredientId);
        BigDecimal newTotalStock = sumRemainingStock(allBatches);
        publishStockChanged(validEstablishmentId, ingredient.getId(), newTotalStock);
        return toAdminDto(ingredient, allBatches);
    }

    @Transactional
    public AdminIngredientDto adjustIngredientStock(
            UUID establishmentId,
            UUID ingredientId,
            AdjustIngredientStockRequest request
    ) {
        UUID validEstablishmentId = requireEstablishmentId(establishmentId);
        if (request.targetStock() == null || request.targetStock().compareTo(BigDecimal.ZERO) < 0) {
            throw ApiException.badRequest(
                    "INVALID_STOCK_QUANTITY",
                    "El stock no puede ser menor a cero."
            );
        }

        Ingredient ingredient = requireActiveLockedIngredient(validEstablishmentId, ingredientId);
        BigDecimal targetStock = normalizeQuantity(request.targetStock());
        List<IngredientBatch> batches = batchRepository.findByIngredientIdOrderByCreatedAtAscIdAsc(ingredientId);
        BigDecimal currentTotal = sumRemainingStock(batches);

        int comparison = targetStock.compareTo(currentTotal);
        if (comparison == 0) {
            return toAdminDto(ingredient, batches);
        }

        if (comparison < 0) {
            BigDecimal toDeduct = currentTotal.subtract(targetStock);
            for (IngredientBatch batch : batches) {
                if (toDeduct.compareTo(BigDecimal.ZERO) <= 0) {
                    break;
                }
                BigDecimal available = batch.getRemainingQuantity();
                if (available.compareTo(BigDecimal.ZERO) <= 0) {
                    continue;
                }
                BigDecimal deducted = available.min(toDeduct);
                batch.setRemainingQuantity(available.subtract(deducted));
                toDeduct = toDeduct.subtract(deducted);
            }
            publishStockChanged(validEstablishmentId, ingredient.getId(), targetStock);
            return toAdminDto(ingredient, batches);
        }

        BigDecimal addedQuantity = targetStock.subtract(currentTotal);
        BigDecimal unitCost = requirePositiveCost(request.unitCost());
        IngredientBatch addedBatch = new IngredientBatch(
                UUID.randomUUID(),
                ingredient.getId(),
                addedQuantity,
                addedQuantity,
                unitCost,
                Instant.now()
        );
        batchRepository.save(addedBatch);

        List<IngredientBatch> updatedBatches = new java.util.ArrayList<>(batches);
        updatedBatches.add(addedBatch);
        publishStockChanged(validEstablishmentId, ingredient.getId(), targetStock);
        return toAdminDto(ingredient, updatedBatches);
    }

    private Ingredient requireActiveLockedIngredient(UUID establishmentId, UUID ingredientId) {
        Ingredient ingredient = ingredientRepository.findLockedByIdAndEstablishmentId(ingredientId, establishmentId)
                .orElseThrow(() -> ApiException.notFound(
                        "INGREDIENT_NOT_FOUND",
                        "No se encontró el ingrediente en el establecimiento."
                ));
        if (ingredient.getStatus() == IngredientStatus.DISCONTINUED) {
            throw ApiException.conflict(
                    "INGREDIENT_DISCONTINUED",
                    "El ingrediente está discontinuado. Reactívalo antes de modificar su stock."
            );
        }
        return ingredient;
    }

    private void publishStockChanged(UUID establishmentId, UUID ingredientId, BigDecimal newTotalStock) {
        eventPublisher.publishEvent(new IngredientStockChangedEvent(
                establishmentId,
                ingredientId,
                newTotalStock,
                Instant.now()
        ));
    }

    private static BigDecimal requirePositiveCost(BigDecimal unitCost) {
        if (unitCost == null || unitCost.compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest(
                    "INVALID_UNIT_COST",
                    "El costo unitario debe ser mayor a cero."
            );
        }
        return unitCost.setScale(2, RoundingMode.HALF_UP);
    }

    private AdminIngredientDto updateIngredientStatus(
            UUID establishmentId,
            UUID ingredientId,
            IngredientStatus targetStatus
    ) {
        UUID validEstablishmentId = requireEstablishmentId(establishmentId);
        Ingredient ingredient = ingredientRepository.findByIdAndEstablishmentId(ingredientId, validEstablishmentId)
                .orElseThrow(() -> ApiException.notFound(
                        "INGREDIENT_NOT_FOUND",
                        "No se encontró el ingrediente en el establecimiento."
                ));

        ingredient.setStatus(targetStatus);
        Ingredient saved = ingredientRepository.save(ingredient);
        List<IngredientBatch> batches = batchRepository.findByIngredientIdOrderByCreatedAtAscIdAsc(ingredientId);
        return toAdminDto(saved, batches);
    }

    private List<Ingredient> findIngredientsByStatus(UUID establishmentId, String statusFilter) {
        if (statusFilter == null || statusFilter.isBlank()) {
            return ingredientRepository.findByEstablishmentIdAndStatusOrderByNameAsc(
                    establishmentId,
                    IngredientStatus.ACTIVE
            );
        }
        String normalized = statusFilter.trim().toUpperCase(Locale.ROOT);
        if ("ALL".equals(normalized)) {
            return ingredientRepository.findByEstablishmentIdOrderByNameAsc(establishmentId);
        }
        if ("DISCONTINUED".equals(normalized)) {
            return ingredientRepository.findByEstablishmentIdAndStatusOrderByNameAsc(
                    establishmentId,
                    IngredientStatus.DISCONTINUED
            );
        }
        if ("ACTIVE".equals(normalized)) {
            return ingredientRepository.findByEstablishmentIdAndStatusOrderByNameAsc(
                    establishmentId,
                    IngredientStatus.ACTIVE
            );
        }
        throw ApiException.badRequest(
                "INVALID_STATUS_FILTER",
                "Filtro de estado inválido. Valores permitidos: ACTIVE, DISCONTINUED, ALL."
        );
    }

    private AdminIngredientDto toAdminDto(Ingredient ingredient, List<IngredientBatch> batches) {
        BigDecimal totalStock = sumRemainingStock(batches);
        List<IngredientBatchDto> batchDtos = batches.stream()
                .map(batch -> new IngredientBatchDto(
                        batch.getId(),
                        batch.getInitialQuantity(),
                        batch.getRemainingQuantity(),
                        batch.getUnitCost(),
                        batch.getCreatedAt()
                ))
                .toList();

        return new AdminIngredientDto(
                ingredient.getId(),
                ingredient.getName(),
                ingredient.getUnit(),
                ingredient.getStatus(),
                totalStock,
                !batches.isEmpty(),
                batchDtos
        );
    }

    private static BigDecimal sumRemainingStock(List<IngredientBatch> batches) {
        return batches.stream()
                .map(IngredientBatch::getRemainingQuantity)
                .reduce(ZERO_STOCK, BigDecimal::add)
                .setScale(3, RoundingMode.HALF_UP);
    }

    private static UUID requireEstablishmentId(UUID establishmentId) {
        if (establishmentId == null) {
            throw ApiException.forbidden("La cuenta no tiene un establecimiento asignado.");
        }
        return establishmentId;
    }

    private static String normalizeName(String rawName) {
        if (rawName == null || rawName.trim().isEmpty()) {
            throw ApiException.badRequest("INVALID_INGREDIENT_NAME", "El nombre del ingrediente es obligatorio.");
        }
        return rawName.trim();
    }

    private static BigDecimal normalizeQuantity(BigDecimal value) {
        if (value == null) {
            return ZERO_STOCK;
        }
        return value.setScale(3, RoundingMode.HALF_UP);
    }
}
