package com.comedor.menu.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "dishes")
public class Dish {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(name = "establishment_id", nullable = false, updatable = false)
    private UUID establishmentId;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 1000)
    private String description;

    @Column(name = "photo_image_id")
    private UUID photoImageId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private DishStatus status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public Dish() {
    }

    public Dish(UUID id, UUID establishmentId, String name, String description) {
        this.id = id != null ? id : UUID.randomUUID();
        this.establishmentId = establishmentId;
        this.name = name != null ? name.trim() : null;
        this.description = description != null ? description.trim() : null;
        this.status = DishStatus.DRAFT;
    }

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        if (id == null) {
            id = UUID.randomUUID();
        }
        if (status == null) {
            status = DishStatus.DRAFT;
        }
        if (createdAt == null) {
            createdAt = now;
        }
        if (updatedAt == null) {
            updatedAt = now;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }

    public boolean isDraft() {
        return status == DishStatus.DRAFT;
    }

    public boolean isPendingReview() {
        return status == DishStatus.PENDING_REVIEW;
    }

    public void submitForReview() {
        this.status = DishStatus.PENDING_REVIEW;
        this.updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public UUID getEstablishmentId() {
        return establishmentId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name != null ? name.trim() : null;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description != null ? description.trim() : null;
    }

    public UUID getPhotoImageId() {
        return photoImageId;
    }

    public void setPhotoImageId(UUID photoImageId) {
        this.photoImageId = photoImageId;
    }

    public DishStatus getStatus() {
        return status;
    }

    public void setStatus(DishStatus status) {
        this.status = status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void touchUpdatedAt() {
        this.updatedAt = Instant.now();
    }
}
