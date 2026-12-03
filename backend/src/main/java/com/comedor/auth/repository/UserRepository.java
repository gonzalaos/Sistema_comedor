package com.comedor.auth.repository;

import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByContactEmail(String contactEmail);

    List<User> findByEstablishmentIdAndActiveTrueAndDeletedAtIsNullOrderByCreatedAtAsc(UUID establishmentId);

    Optional<User> findByIdAndEstablishmentIdAndActiveTrueAndDeletedAtIsNull(UUID id, UUID establishmentId);

    long countByEstablishmentIdAndRoleAndActiveTrueAndDeletedAtIsNull(UUID establishmentId, UserRole role);
}
