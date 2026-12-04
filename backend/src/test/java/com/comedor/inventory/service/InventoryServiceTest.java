package com.comedor.inventory.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.comedor.inventory.dto.AdminIngredientDto;
import com.comedor.inventory.dto.CreateIngredientRequest;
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
        when(batchRepository.findByIngredientIdInOrderByCreatedAtAscIdAsc(eq(List.of(activeSalt.getId(), id1))))
                .thenReturn(List.of());

        List<AdminIngredientDto> filtered = inventoryService.listAdminIngredients(
                establishmentId,
                "ACTIVE",
                "tom"
        );

        assertThat(filtered).hasSize(1);
        assertThat(filtered.get(0).name()).isEqualTo("Tomate");
    }
}
