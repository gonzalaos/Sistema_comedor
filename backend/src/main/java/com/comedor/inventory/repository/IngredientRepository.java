package com.comedor.inventory.repository;

import com.comedor.inventory.model.Ingredient;
import com.comedor.inventory.model.IngredientStatus;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface IngredientRepository extends JpaRepository<Ingredient, UUID> {

    List<Ingredient> findByEstablishmentIdOrderByNameAsc(UUID establishmentId);

    List<Ingredient> findByEstablishmentIdAndStatusOrderByNameAsc(UUID establishmentId, IngredientStatus status);

    Optional<Ingredient> findByIdAndEstablishmentId(UUID id, UUID establishmentId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Ingredient i WHERE i.id = :id AND i.establishmentId = :establishmentId")
    Optional<Ingredient> findLockedByIdAndEstablishmentId(
            @Param("id") UUID id,
            @Param("establishmentId") UUID establishmentId
    );

    boolean existsByEstablishmentIdAndNameIgnoreCase(UUID establishmentId, String name);

    boolean existsByEstablishmentIdAndNameIgnoreCaseAndIdNot(UUID establishmentId, String name, UUID id);
}
