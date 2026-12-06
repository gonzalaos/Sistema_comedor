package com.comedor.menu.repository;

import com.comedor.menu.model.Dish;
import com.comedor.menu.model.DishStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DishRepository extends JpaRepository<Dish, UUID> {

    Optional<Dish> findByIdAndEstablishmentId(UUID id, UUID establishmentId);

    List<Dish> findByEstablishmentIdOrderByUpdatedAtDesc(UUID establishmentId);

    List<Dish> findByEstablishmentIdAndStatusOrderByUpdatedAtDesc(UUID establishmentId, DishStatus status);

    @Query("SELECT COUNT(d) > 0 FROM Dish d WHERE d.establishmentId = :establishmentId AND LOWER(TRIM(d.name)) = LOWER(TRIM(:name))")
    boolean existsByEstablishmentIdAndNormalizedName(
            @Param("establishmentId") UUID establishmentId,
            @Param("name") String name
    );

    @Query("SELECT COUNT(d) > 0 FROM Dish d WHERE d.establishmentId = :establishmentId AND LOWER(TRIM(d.name)) = LOWER(TRIM(:name)) AND d.id <> :excludeId")
    boolean existsByEstablishmentIdAndNormalizedNameExcludingId(
            @Param("establishmentId") UUID establishmentId,
            @Param("name") String name,
            @Param("excludeId") UUID excludeId
    );
}
