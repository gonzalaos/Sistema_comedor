package com.comedor.establishment.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "establishments")
public class Establishment {

    public static final String DEFAULT_TIMEZONE = "America/Argentina/Buenos_Aires";

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(name = "normalized_name", nullable = false, length = 120)
    private String normalizedName;

    @Column(nullable = false, unique = true, length = 120)
    private String slug;

    @Column(nullable = false, length = 64)
    private String timezone = DEFAULT_TIMEZONE;

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(nullable = false)
    private boolean open = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public Establishment() {
    }

    public Establishment(UUID id, String name, String normalizedName, boolean enabled, boolean open) {
        this.id = id != null ? id : UUID.randomUUID();
        this.name = name;
        this.normalizedName = normalizedName;
        this.slug = deriveFallbackSlug(normalizedName);
        this.timezone = DEFAULT_TIMEZONE;
        this.enabled = enabled;
        this.open = open;
    }

    public Establishment(UUID id, String name, String normalizedName, String slug, String timezone, boolean enabled, boolean open) {
        this.id = id != null ? id : UUID.randomUUID();
        this.name = name;
        this.normalizedName = normalizedName;
        this.slug = (slug != null && !slug.isBlank()) ? slug : deriveFallbackSlug(normalizedName);
        this.timezone = (timezone != null && !timezone.isBlank()) ? timezone : DEFAULT_TIMEZONE;
        this.enabled = enabled;
        this.open = open;
    }

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        if (id == null) {
            id = UUID.randomUUID();
        }
        if (slug == null || slug.isBlank()) {
            slug = deriveFallbackSlug(normalizedName);
        }
        if (timezone == null || timezone.isBlank()) {
            timezone = DEFAULT_TIMEZONE;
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

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getNormalizedName() {
        return normalizedName;
    }

    public void setNormalizedName(String normalizedName) {
        this.normalizedName = normalizedName;
    }

    public String getSlug() {
        return slug;
    }

    public void setSlug(String slug) {
        this.slug = slug;
    }

    public String getTimezone() {
        return timezone;
    }

    public void setTimezone(String timezone) {
        this.timezone = timezone;
    }

    private static String deriveFallbackSlug(String source) {
        if (source == null || source.isBlank()) {
            return "comedor";
        }
        String cleaned = source.trim().toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (cleaned.isEmpty()) {
            return "comedor";
        }
        return cleaned.length() > 120 ? cleaned.substring(0, 120) : cleaned;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public boolean isOpen() {
        return open;
    }

    public void setOpen(boolean open) {
        this.open = open;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (o == null || getClass() != o.getClass()) {
            return false;
        }
        Establishment that = (Establishment) o;
        return id != null && Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}
