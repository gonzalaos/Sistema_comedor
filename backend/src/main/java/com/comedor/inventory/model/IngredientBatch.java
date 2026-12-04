package com.comedor.inventory.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "ingredient_batches")
public class IngredientBatch {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(name = "ingredient_id", nullable = false, updatable = false)
    private UUID ingredientId;

    @Column(name = "initial_quantity", nullable = false, precision = 14, scale = 3, updatable = false)
    private BigDecimal initialQuantity;

    @Column(name = "remaining_quantity", nullable = false, precision = 14, scale = 3)
    private BigDecimal remainingQuantity;

    @Column(name = "unit_cost", nullable = false, precision = 12, scale = 2, updatable = false)
    private BigDecimal unitCost;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public IngredientBatch() {
    }

    public IngredientBatch(
            UUID id,
            UUID ingredientId,
            BigDecimal initialQuantity,
            BigDecimal remainingQuantity,
            BigDecimal unitCost,
            Instant createdAt
    ) {
        this.id = id != null ? id : UUID.randomUUID();
        this.ingredientId = ingredientId;
        this.initialQuantity = normalizeQuantity(initialQuantity);
        this.remainingQuantity = normalizeQuantity(remainingQuantity);
        this.unitCost = normalizeCost(unitCost);
        this.createdAt = createdAt;
    }

    @PrePersist
    protected void onCreate() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    public UUID getId() {
        return id;
    }

    public UUID getIngredientId() {
        return ingredientId;
    }

    public BigDecimal getInitialQuantity() {
        return initialQuantity;
    }

    public BigDecimal getRemainingQuantity() {
        return remainingQuantity;
    }

    public void setRemainingQuantity(BigDecimal remainingQuantity) {
        this.remainingQuantity = normalizeQuantity(remainingQuantity);
    }

    public BigDecimal getUnitCost() {
        return unitCost;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    private static BigDecimal normalizeQuantity(BigDecimal value) {
        return value != null ? value.setScale(3, RoundingMode.HALF_UP) : null;
    }

    private static BigDecimal normalizeCost(BigDecimal value) {
        return value != null ? value.setScale(2, RoundingMode.HALF_UP) : null;
    }
}
