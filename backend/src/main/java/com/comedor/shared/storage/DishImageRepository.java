package com.comedor.shared.storage;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DishImageRepository extends JpaRepository<DishImage, UUID> {
}
