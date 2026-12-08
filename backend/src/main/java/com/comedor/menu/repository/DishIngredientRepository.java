package com.comedor.menu.repository;

import com.comedor.menu.model.DishIngredient;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DishIngredientRepository extends JpaRepository<DishIngredient, UUID> {

    List<DishIngredient> findByDishId(UUID dishId);

    List<DishIngredient> findByDishIdIn(List<UUID> dishIds);

    void deleteByDishId(UUID dishId);
}
