package com.comedor.establishment.repository;

import com.comedor.establishment.model.Establishment;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface EstablishmentRepository extends JpaRepository<Establishment, UUID> {

    List<Establishment> findByEnabledTrueOrderByNameAsc();

    @Query("SELECT e FROM Establishment e WHERE e.enabled = true AND LOWER(e.normalizedName) LIKE LOWER(CONCAT('%', :q, '%')) ORDER BY e.name ASC")
    List<Establishment> searchEnabledByNormalizedName(@Param("q") String query);

    Optional<Establishment> findByIdAndEnabledTrue(UUID id);

    boolean existsBySlug(String slug);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Establishment e WHERE e.id = :id")
    Optional<Establishment> findByIdForUpdate(@Param("id") UUID id);
}
