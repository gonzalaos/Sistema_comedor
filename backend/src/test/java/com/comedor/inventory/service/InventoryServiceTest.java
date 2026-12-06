package com.comedor.inventory.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.comedor.inventory.dto.AddIngredientBatchRequest;
import com.comedor.inventory.dto.AdjustIngredientStockRequest;
import com.comedor.inventory.dto.AdminIngredientDto;
import com.comedor.inventory.dto.CreateIngredientRequest;
import com.comedor.inventory.dto.KitchenIngredientDto;
import com.comedor.inventory.dto.UpdateIngredientRequest;
import com.comedor.inventory.model.Ingredient;
import com.comedor.inventory.model.IngredientBatch;
import com.comedor.inventory.model.IngredientStatus;
import com.comedor.inventory.model.IngredientStockChangedEvent;
import com.comedor.inventory.model.IngredientUnit;
import com.comedor.inventory.repository.IngredientBatchRepository;
import com.comedor.inventory.repository.IngredientRepository;
import com.comedor.shared.exception.ApiException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;

@ExtendWith(MockitoExtension.class)
class InventoryServiceTest {

    @Mock
    private IngredientRepository ingredientRepository;

    @Mock
    private IngredientBatchRepository batchRepository;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    private InventoryService inventoryService;

    private UUID establishmentId;

    @BeforeEach
    void setUp() {
        inventoryService = new InventoryService(ingredientRepository, batchRepository, eventPublisher);
        establishmentId = UUID.randomUUID();
    }

    @Test
    void createIngredientWithZeroStockCreatesNoBatchAndRequiresNoCost() {
        CreateIngredientRequest request = new CreateIngredientRequest(
                "  Sal fina ",
                IngredientUnit.KILOGRAM,
                BigDecimal.ZERO,
                null
        );
        when(ingredientRepository.existsByEstablishmentIdAndNameIgnoreCase(establishmentId, "Sal fina"))
                .thenReturn(false);
        when(ingredientRepository.save(any(Ingredient.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        AdminIngredientDto result = inventoryService.createIngredient(establishmentId, request);

        assertThat(result.name()).isEqualTo("Sal fina");
        assertThat(result.unit()).isEqualTo(IngredientUnit.KILOGRAM);
        assertThat(result.status()).isEqualTo(IngredientStatus.ACTIVE);
        assertThat(result.totalStock()).isEqualByComparingTo("0.000");
        assertThat(result.hasBatches()).isFalse();
        assertThat(result.batches()).isEmpty();
        verify(batchRepository, never()).save(any());
        verify(eventPublisher, never()).publishEvent(any(IngredientStockChangedEvent.class));
    }

    @Test
    void createIngredientWithPositiveStockCreatesBatchOneAndPublishesEvent() {
        CreateIngredientRequest request = new CreateIngredientRequest(
                "Tomate",
                IngredientUnit.KILOGRAM,
                new BigDecimal("5.000"),
                new BigDecimal("1000.00")
        );
        when(ingredientRepository.existsByEstablishmentIdAndNameIgnoreCase(establishmentId, "Tomate"))
                .thenReturn(false);
        when(ingredientRepository.save(any(Ingredient.class)))
                .thenAnswer(inv -> inv.getArgument(0));
        when(batchRepository.save(any(IngredientBatch.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        AdminIngredientDto result = inventoryService.createIngredient(establishmentId, request);

        assertThat(result.totalStock()).isEqualByComparingTo("5.000");
        assertThat(result.hasBatches()).isTrue();
        assertThat(result.batches()).hasSize(1);
        assertThat(result.batches().get(0).initialQuantity()).isEqualByComparingTo("5.000");
        assertThat(result.batches().get(0).remainingQuantity()).isEqualByComparingTo("5.000");
        assertThat(result.batches().get(0).unitCost()).isEqualByComparingTo("1000.00");

        ArgumentCaptor<IngredientStockChangedEvent> eventCaptor =
                ArgumentCaptor.forClass(IngredientStockChangedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        assertThat(eventCaptor.getValue().establishmentId()).isEqualTo(establishmentId);
        assertThat(eventCaptor.getValue().newTotalStock()).isEqualByComparingTo("5.000");
    }

    @Test
    void createIngredientRejectsPositiveStockWithoutPositiveUnitCost() {
        CreateIngredientRequest request = new CreateIngredientRequest(
                "Tomate",
                IngredientUnit.KILOGRAM,
                new BigDecimal("2.000"),
                BigDecimal.ZERO
        );
        when(ingredientRepository.existsByEstablishmentIdAndNameIgnoreCase(establishmentId, "Tomate"))
                .thenReturn(false);

        assertThatThrownBy(() -> inventoryService.createIngredient(establishmentId, request))
                .isInstanceOf(ApiException.class)
                .extracting(ex -> ((ApiException) ex).getStatus())
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void createIngredientRejectsDuplicateCaseInsensitiveNameInSameEstablishment() {
        CreateIngredientRequest request = new CreateIngredientRequest(
                "tomate",
                IngredientUnit.KILOGRAM,
                BigDecimal.ZERO,
                null
        );
        when(ingredientRepository.existsByEstablishmentIdAndNameIgnoreCase(establishmentId, "tomate"))
                .thenReturn(true);

        assertThatThrownBy(() -> inventoryService.createIngredient(establishmentId, request))
                .isInstanceOf(ApiException.class)
                .extracting(ex -> ((ApiException) ex).getStatus())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void updateIngredientBlocksUnitChangeWhenBatchesExist() {
        UUID ingredientId = UUID.randomUUID();
        Ingredient existing = new Ingredient(
                ingredientId,
                establishmentId,
                "Tomate",
                IngredientUnit.KILOGRAM,
                IngredientStatus.ACTIVE
        );
        when(ingredientRepository.findByIdAndEstablishmentId(ingredientId, establishmentId))
                .thenReturn(Optional.of(existing));
        when(ingredientRepository.existsByEstablishmentIdAndNameIgnoreCaseAndIdNot(
                establishmentId,
                "Tomate perita",
                ingredientId
        )).thenReturn(false);
        when(batchRepository.existsByIngredientId(ingredientId)).thenReturn(true);

        UpdateIngredientRequest request = new UpdateIngredientRequest("Tomate perita", IngredientUnit.GRAM);

        assertThatThrownBy(() -> inventoryService.updateIngredient(establishmentId, ingredientId, request))
                .isInstanceOf(ApiException.class)
                .extracting(ex -> ((ApiException) ex).getStatus())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void updateIngredientAllowsNameAndUnitEditWhenNoBatchesExist() {
        UUID ingredientId = UUID.randomUUID();
        Ingredient existing = new Ingredient(
                ingredientId,
                establishmentId,
                "Sal",
                IngredientUnit.KILOGRAM,
                IngredientStatus.ACTIVE
        );
        when(ingredientRepository.findByIdAndEstablishmentId(ingredientId, establishmentId))
                .thenReturn(Optional.of(existing));
        when(ingredientRepository.existsByEstablishmentIdAndNameIgnoreCaseAndIdNot(
                establishmentId,
                "Sal entrefina",
                ingredientId
        )).thenReturn(false);
        when(batchRepository.existsByIngredientId(ingredientId)).thenReturn(false);
        when(ingredientRepository.save(existing)).thenReturn(existing);
        when(batchRepository.findByIngredientIdOrderByCreatedAtAscIdAsc(ingredientId)).thenReturn(List.of());

        AdminIngredientDto updated = inventoryService.updateIngredient(
                establishmentId,
                ingredientId,
                new UpdateIngredientRequest("Sal entrefina", IngredientUnit.GRAM)
        );

        assertThat(updated.name()).isEqualTo("Sal entrefina");
        assertThat(updated.unit()).isEqualTo(IngredientUnit.GRAM);
    }

    @Test
    void discontinueAndReactivatePreserveBatchesAndIsolateEstablishment() {
        UUID ingredientId = UUID.randomUUID();
        Ingredient existing = new Ingredient(
                ingredientId,
                establishmentId,
                "Tomate",
                IngredientUnit.KILOGRAM,
                IngredientStatus.ACTIVE
        );
        IngredientBatch batch = new IngredientBatch(
                UUID.randomUUID(),
                ingredientId,
                new BigDecimal("5.000"),
                new BigDecimal("3.000"),
                new BigDecimal("1000.00"),
                Instant.now()
        );
        when(ingredientRepository.findByIdAndEstablishmentId(ingredientId, establishmentId))
                .thenReturn(Optional.of(existing));
        when(ingredientRepository.save(existing)).thenReturn(existing);
        when(batchRepository.findByIngredientIdOrderByCreatedAtAscIdAsc(ingredientId))
                .thenReturn(List.of(batch));

        AdminIngredientDto discontinued = inventoryService.discontinueIngredient(establishmentId, ingredientId);
        assertThat(discontinued.status()).isEqualTo(IngredientStatus.DISCONTINUED);
        assertThat(discontinued.totalStock()).isEqualByComparingTo("3.000");
        assertThat(discontinued.batches()).hasSize(1);

        AdminIngredientDto reactivated = inventoryService.reactivateIngredient(establishmentId, ingredientId);
        assertThat(reactivated.status()).isEqualTo(IngredientStatus.ACTIVE);
        assertThat(reactivated.totalStock()).isEqualByComparingTo("3.000");

        UUID otherEstablishmentId = UUID.randomUUID();
        when(ingredientRepository.findByIdAndEstablishmentId(ingredientId, otherEstablishmentId))
                .thenReturn(Optional.empty());
        assertThatThrownBy(() -> inventoryService.discontinueIngredient(otherEstablishmentId, ingredientId))
                .isInstanceOf(ApiException.class)
                .extracting(ex -> ((ApiException) ex).getStatus())
                .isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void listAdminIngredientsFiltersByStatusAndSearchQuery() {
        UUID id1 = UUID.randomUUID();
        Ingredient activeTomato = new Ingredient(
                id1,
                establishmentId,
                "Tomate",
                IngredientUnit.KILOGRAM,
                IngredientStatus.ACTIVE
        );
        Ingredient activeSalt = new Ingredient(
                UUID.randomUUID(),
                establishmentId,
                "Sal",
                IngredientUnit.GRAM,
                IngredientStatus.ACTIVE
        );
        when(ingredientRepository.findByEstablishmentIdAndStatusOrderByNameAsc(
                establishmentId,
                IngredientStatus.ACTIVE
        )).thenReturn(List.of(activeSalt, activeTomato));
        when(batchRepository.findByIngredientIdInOrderByCreatedAtAscIdAsc(eq(List.of(id1))))
                .thenReturn(List.of());

        List<AdminIngredientDto> filtered = inventoryService.listAdminIngredients(
                establishmentId,
                "ACTIVE",
                "tom"
        );

        assertThat(filtered).hasSize(1);
        assertThat(filtered.get(0).name()).isEqualTo("Tomate");
    }

    @Test
    void addIngredientBatchCreatesChronologicalBatchAndPublishesStockEvent() {
        UUID ingredientId = UUID.randomUUID();
        Ingredient ingredient = new Ingredient(
                ingredientId,
                establishmentId,
                "Tomate",
                IngredientUnit.KILOGRAM,
                IngredientStatus.ACTIVE
        );
        IngredientBatch existingBatch = new IngredientBatch(
                UUID.randomUUID(),
                ingredientId,
                new BigDecimal("5.000"),
                new BigDecimal("5.000"),
                new BigDecimal("1000.00"),
                Instant.parse("2026-12-04T19:00:00Z")
        );
        when(ingredientRepository.findLockedByIdAndEstablishmentId(ingredientId, establishmentId))
                .thenReturn(Optional.of(ingredient));
        when(batchRepository.save(any(IngredientBatch.class)))
                .thenAnswer(inv -> inv.getArgument(0));
        when(batchRepository.findByIngredientIdOrderByCreatedAtAscIdAsc(ingredientId))
                .thenAnswer(inv -> List.of(
                        existingBatch,
                        new IngredientBatch(
                                UUID.randomUUID(),
                                ingredientId,
                                new BigDecimal("10.000"),
                                new BigDecimal("10.000"),
                                new BigDecimal("1400.00"),
                                Instant.parse("2026-12-04T19:10:00Z")
                        )
                ));

        AdminIngredientDto result = inventoryService.addIngredientBatch(
                establishmentId,
                ingredientId,
                new AddIngredientBatchRequest(new BigDecimal("10.000"), new BigDecimal("1400.00"))
        );

        assertThat(result.totalStock()).isEqualByComparingTo("15.000");
        assertThat(result.batches()).hasSize(2);
        ArgumentCaptor<IngredientStockChangedEvent> eventCaptor =
                ArgumentCaptor.forClass(IngredientStockChangedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        assertThat(eventCaptor.getValue().newTotalStock()).isEqualByComparingTo("15.000");
    }

    @Test
    void addIngredientBatchRejectsDiscontinuedIngredient() {
        UUID ingredientId = UUID.randomUUID();
        Ingredient discontinued = new Ingredient(
                ingredientId,
                establishmentId,
                "Tomate",
                IngredientUnit.KILOGRAM,
                IngredientStatus.DISCONTINUED
        );
        when(ingredientRepository.findLockedByIdAndEstablishmentId(ingredientId, establishmentId))
                .thenReturn(Optional.of(discontinued));

        assertThatThrownBy(() -> inventoryService.addIngredientBatch(
                establishmentId,
                ingredientId,
                new AddIngredientBatchRequest(new BigDecimal("5.000"), new BigDecimal("1000.00"))
        ))
                .isInstanceOf(ApiException.class)
                .extracting(ex -> ((ApiException) ex).getStatus())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void adjustIngredientStockDownwardDeductsInStrictFifoOrderAcrossMultipleBatches() {
        UUID ingredientId = UUID.randomUUID();
        Ingredient ingredient = new Ingredient(
                ingredientId,
                establishmentId,
                "Tomate",
                IngredientUnit.KILOGRAM,
                IngredientStatus.ACTIVE
        );
        IngredientBatch batch1 = new IngredientBatch(
                UUID.randomUUID(),
                ingredientId,
                new BigDecimal("5.000"),
                new BigDecimal("5.000"),
                new BigDecimal("1000.00"),
                Instant.parse("2026-12-04T19:00:00Z")
        );
        IngredientBatch batch2 = new IngredientBatch(
                UUID.randomUUID(),
                ingredientId,
                new BigDecimal("10.000"),
                new BigDecimal("10.000"),
                new BigDecimal("1400.00"),
                Instant.parse("2026-12-04T19:10:00Z")
        );
        when(ingredientRepository.findLockedByIdAndEstablishmentId(ingredientId, establishmentId))
                .thenReturn(Optional.of(ingredient));
        when(batchRepository.findByIngredientIdOrderByCreatedAtAscIdAsc(ingredientId))
                .thenReturn(List.of(batch1, batch2));

        AdminIngredientDto result = inventoryService.adjustIngredientStock(
                establishmentId,
                ingredientId,
                new AdjustIngredientStockRequest(new BigDecimal("8.000"), null)
        );

        assertThat(batch1.getRemainingQuantity()).isEqualByComparingTo("0.000");
        assertThat(batch2.getRemainingQuantity()).isEqualByComparingTo("8.000");
        assertThat(result.totalStock()).isEqualByComparingTo("8.000");
        verify(eventPublisher).publishEvent(any(IngredientStockChangedEvent.class));
    }

    @Test
    void adjustIngredientStockUpwardCreatesNewBatchAndRequiresPositiveCost() {
        UUID ingredientId = UUID.randomUUID();
        Ingredient ingredient = new Ingredient(
                ingredientId,
                establishmentId,
                "Tomate",
                IngredientUnit.KILOGRAM,
                IngredientStatus.ACTIVE
        );
        IngredientBatch batch2 = new IngredientBatch(
                UUID.randomUUID(),
                ingredientId,
                new BigDecimal("10.000"),
                new BigDecimal("8.000"),
                new BigDecimal("1400.00"),
                Instant.parse("2026-12-04T19:10:00Z")
        );
        when(ingredientRepository.findLockedByIdAndEstablishmentId(ingredientId, establishmentId))
                .thenReturn(Optional.of(ingredient));
        when(batchRepository.findByIngredientIdOrderByCreatedAtAscIdAsc(ingredientId))
                .thenReturn(List.of(batch2));

        assertThatThrownBy(() -> inventoryService.adjustIngredientStock(
                establishmentId,
                ingredientId,
                new AdjustIngredientStockRequest(new BigDecimal("12.000"), null)
        ))
                .isInstanceOf(ApiException.class)
                .extracting(ex -> ((ApiException) ex).getStatus())
                .isEqualTo(HttpStatus.BAD_REQUEST);

        when(batchRepository.save(any(IngredientBatch.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        AdminIngredientDto increased = inventoryService.adjustIngredientStock(
                establishmentId,
                ingredientId,
                new AdjustIngredientStockRequest(new BigDecimal("12.000"), new BigDecimal("1500.00"))
        );

        assertThat(increased.totalStock()).isEqualByComparingTo("12.000");
        verify(batchRepository).save(any(IngredientBatch.class));
    }

    @Test
    void adjustIngredientStockRejectsNegativeValuesAndDiscontinuedIngredients() {
        UUID ingredientId = UUID.randomUUID();
        Ingredient discontinued = new Ingredient(
                ingredientId,
                establishmentId,
                "Tomate",
                IngredientUnit.KILOGRAM,
                IngredientStatus.DISCONTINUED
        );
        when(ingredientRepository.findLockedByIdAndEstablishmentId(ingredientId, establishmentId))
                .thenReturn(Optional.of(discontinued));

        assertThatThrownBy(() -> inventoryService.adjustIngredientStock(
                establishmentId,
                ingredientId,
                new AdjustIngredientStockRequest(new BigDecimal("5.000"), null)
        ))
                .isInstanceOf(ApiException.class)
                .extracting(ex -> ((ApiException) ex).getStatus())
                .isEqualTo(HttpStatus.CONFLICT);

        assertThatThrownBy(() -> inventoryService.adjustIngredientStock(
                establishmentId,
                ingredientId,
                new AdjustIngredientStockRequest(new BigDecimal("-1.000"), null)
        ))
                .isInstanceOf(ApiException.class)
                .extracting(ex -> ((ApiException) ex).getStatus())
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void listKitchenIngredientsReturnsOnlyActiveIngredientsForEstablishmentWithSearchAndNoCosts() {
        UUID tomatoId = UUID.randomUUID();
        UUID basilId = UUID.randomUUID();
        Ingredient tomato = new Ingredient(
                tomatoId,
                establishmentId,
                "Tomate",
                IngredientUnit.KILOGRAM,
                IngredientStatus.ACTIVE
        );
        Ingredient basil = new Ingredient(
                basilId,
                establishmentId,
                "Albahaca",
                IngredientUnit.GRAM,
                IngredientStatus.ACTIVE
        );
        IngredientBatch tomatoBatch = new IngredientBatch(
                UUID.randomUUID(),
                tomatoId,
                new BigDecimal("10.000"),
                new BigDecimal("8.000"),
                new BigDecimal("1400.00"),
                Instant.now()
        );
        when(ingredientRepository.findByEstablishmentIdAndStatusOrderByNameAsc(
                establishmentId,
                IngredientStatus.ACTIVE
        )).thenReturn(List.of(basil, tomato));
        when(batchRepository.findByIngredientIdInOrderByCreatedAtAscIdAsc(eq(List.of(basilId, tomatoId))))
                .thenReturn(List.of(tomatoBatch));

        List<KitchenIngredientDto> allActive = inventoryService.listKitchenIngredients(establishmentId, null);
        assertThat(allActive).hasSize(2);
        assertThat(allActive.get(0).name()).isEqualTo("Albahaca");
        assertThat(allActive.get(0).totalStock()).isEqualByComparingTo("0.000");
        assertThat(allActive.get(1).name()).isEqualTo("Tomate");
        assertThat(allActive.get(1).totalStock()).isEqualByComparingTo("8.000");

        when(batchRepository.findByIngredientIdInOrderByCreatedAtAscIdAsc(eq(List.of(tomatoId))))
                .thenReturn(List.of(tomatoBatch));
        List<KitchenIngredientDto> searched = inventoryService.listKitchenIngredients(establishmentId, "tom");
        assertThat(searched).hasSize(1);
        assertThat(searched.get(0).name()).isEqualTo("Tomate");
    }
}
