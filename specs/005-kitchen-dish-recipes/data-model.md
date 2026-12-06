# Data Model: Dish Profiles and Recipe Creation in Kitchen

**Feature**: `005-kitchen-dish-recipes` | **Migration**: `V5__kitchen_dish_recipes.sql`

## Database Schema (PostgreSQL 16)

### 1. `dish_images`

Stores binary image assets managed behind `ImageStorageService` (`PostgresImageStorageService`).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY` | Opaque public identifier used in `/api/v1/media/dishes/{id}` |
| `content_type` | `VARCHAR(32)` | `NOT NULL`, `CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp'))` | Verified from file magic bytes |
| `size_bytes` | `BIGINT` | `NOT NULL`, `CHECK (size_bytes > 0 AND size_bytes <= 5242880)` | Strict 5 MB upper bound |
| `data` | `BYTEA` | `NOT NULL` | Raw binary image bytes |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | Upload timestamp |

### 2. `dishes`

Stores menu dish profiles scoped strictly to an establishment.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY` | Dish identifier |
| `establishment_id` | `UUID` | `NOT NULL`, `FK -> establishments(id) ON DELETE CASCADE` | Tenant isolation key |
| `name` | `VARCHAR(120)` | `NOT NULL`, `CHECK (char_length(trim(name)) > 0)` | Trimmed before persistence |
| `description` | `VARCHAR(1000)` | `NOT NULL`, `CHECK (char_length(trim(description)) > 0)` | Detailed dish description |
| `photo_image_id` | `UUID` | `NULL`, `FK -> dish_images(id) ON DELETE SET NULL` | Optional in `DRAFT`; required on `PENDING_REVIEW` |
| `status` | `VARCHAR(24)` | `NOT NULL DEFAULT 'DRAFT'`, `CHECK (status IN ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'NEEDS_CORRECTION'))` | Forward-compatible with Module 3 & Sprint 5 |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | Last modification timestamp |

**Indexes & Constraints**:
- `uq_dishes_establishment_lower_name`: `UNIQUE INDEX ON dishes (establishment_id, LOWER(TRIM(name)))`
- `idx_dishes_establishment_status`: `INDEX ON dishes (establishment_id, status, updated_at DESC)`

### 3. `dish_ingredients`

Links a dish to its required establishment ingredients and per-serving quantities.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY` | Recipe line identifier |
| `dish_id` | `UUID` | `NOT NULL`, `FK -> dishes(id) ON DELETE CASCADE` | Deleting a draft cascades recipe lines |
| `ingredient_id` | `UUID` | `NOT NULL`, `FK -> ingredients(id) ON DELETE RESTRICT` | Preserves referential integrity with inventory |
| `quantity` | `NUMERIC(14, 3)` | `NOT NULL`, `CHECK (quantity > 0)` | Quantity per serving in ingredient's base inventory unit |

**Indexes & Constraints**:
- `uq_dish_ingredients_dish_ingredient`: `UNIQUE (dish_id, ingredient_id)` — prevents duplicate ingredients in the same recipe.
- `idx_dish_ingredients_dish`: `INDEX ON dish_ingredients (dish_id)`
- `idx_dish_ingredients_ingredient`: `INDEX ON dish_ingredients (ingredient_id)`

---

## Domain Entities & Enums

### `DishStatus` (`com.comedor.menu.model.DishStatus`)
- `DRAFT` (`"Borrador"`): Editable and deletable by `CHEF`.
- `PENDING_REVIEW` (`"Pendiente de revisión"`): Read-only for `CHEF`; awaiting administrator costing and publication in Module 3.
- `PUBLISHED` (`"Publicado"`): Reserved for Sprint 2 Module 3 (not transitioned in Module 2).
- `NEEDS_CORRECTION` (`"Requiere corrección"`): Reserved for Sprint 5 (not transitioned in Module 2).

### `Dish` (`com.comedor.menu.model.Dish`)
- Owns `@ManyToOne(fetch = FetchType.LAZY) Establishment` (or `establishmentId` UUID aligned with `Ingredient` convention).
- Tracks `name`, `description`, `photoImageId`, `status`, `createdAt`, `updatedAt`.
- Helper methods: `isDraft()`, `isPendingReview()`, `submitForReview()`.

### `DishIngredient` (`com.comedor.menu.model.DishIngredient`)
- References `Dish` (`@ManyToOne(fetch = FetchType.LAZY)`) and `Ingredient` (`@ManyToOne(fetch = FetchType.LAZY)`).
- Stores `BigDecimal quantity` (`precision = 14, scale = 3`).

### `DishImage` (`com.comedor.shared.storage.DishImage` / `StoredImage`)
- Internal persistence entity used exclusively by `PostgresImageStorageService`.
- Decoupled via `ImageStorageService` returning `StoredImage(UUID id, String contentType, long sizeBytes, byte[] data)`.

---

## State Machine & Invariants (Module 2)

```text
[New Dish] --(Step 1: POST /dishes)--> DRAFT
DRAFT      --(Step 1/2 edits)--------> DRAFT
DRAFT      --(DELETE /dishes/{id})---> [Deleted (+ photo cleaned up)]
DRAFT      --(Step 3: POST /submit)--> PENDING_REVIEW  (only if base fields + photo + >=1 ingredient + all ingredients ACTIVE)
PENDING_REVIEW ----------------------> Read-only for CHEF (edits, withdrawal, deletion rejected with 409 Conflict)
```

### Cross-Entity Invariants
1. Every `DishIngredient.ingredient` MUST belong to the exact same `establishment_id` as `Dish.establishment_id`.
2. In Step 2 (`PUT /ingredients`), only ingredients with `IngredientStatus.ACTIVE` may be assigned.
3. In Step 3 (`POST /submit`), if any previously assigned ingredient now has `IngredientStatus.DISCONTINUED`, submission MUST fail with `422 Unprocessable Entity` listing the discontinued ingredients.
4. No unit cost, batch history, raw material cost, or selling price is ever mapped into any `com.comedor.menu.dto.Kitchen*` DTO.
