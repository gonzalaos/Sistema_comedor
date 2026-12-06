package com.comedor.inventory.repository;

import com.comedor.inventory.model.IngredientBatch;
import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IngredientBatchRepository extends JpaRepository<IngredientBatch, UUID> {

    List<IngredientBatch> findByIngredientIdOrderByCreatedAtAscIdAsc(UUID ingredientId);

    List<IngredientBatch> findByIngredientIdInOrderByCreatedAtAscIdAsc(Collection<UUID> ingredientIds);

    List<IngredientBatch> findByIngredientIdAndRemainingQuantityGreaterThanOrderByCreatedAtAscIdAsc(
            UUID ingredientId,
            BigDecimal minRemaining
    );

    boolean existsByIngredientId(UUID ingredientId);
}
