# Data Model: Ingredient Inventory and Initial Stock (FIFO)

**Feature**: `004-ingredient-inventory-fifo` | **Date**: 2026-12-04

## Entities

### 1. `Ingredient` (`ingredients`)

Represents a base raw material scoped to a single establishment.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `UUID` | PK, not null | Generated UUID |
| `establishment_id` | `UUID` | FK -> `establishments(id)`, not null | Strict tenant isolation |
| `name` | `VARCHAR(120)` | Not null, trimmed | Case-insensitive unique per `establishment_id` (`LOWER(name)`) |
| `unit` | `IngredientUnit` (`VARCHAR(16)`) | Not null (`GRAM`, `KILOGRAM`, `MILLILITER`, `LITER`, `UNIT`) | Mapped to closed UI labels `g`, `kg`, `ml`, `l`, `unidad` |
| `status` | `IngredientStatus` (`VARCHAR(20)`) | Not null (`ACTIVE`, `DISCONTINUED`) | Defaults to `ACTIVE` |
| `created_at` | `TIMESTAMPTZ` | Not null | UTC creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | Not null | UTC last update timestamp |

**Indexes & Constraints**:
- `uq_ingredients_establishment_lower_name`: `UNIQUE (establishment_id, LOWER(name))`
- `idx_ingredients_establishment_status`: `INDEX (establishment_id, status, name)`

### 2. `IngredientBatch` (`ingredient_batches`)

Represents a chronological purchase/entry lot for a specific `Ingredient`.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `UUID` | PK, not null | Tie-breaker for FIFO ordering |
| `ingredient_id` | `UUID` | FK -> `ingredients(id)`, not null | Parent ingredient |
| `initial_quantity` | `NUMERIC(14, 3)` (`BigDecimal`) | Not null, `> 0` | Original quantity entered |
| `remaining_quantity` | `NUMERIC(14, 3)` (`BigDecimal`) | Not null, `>= 0`, `<= initial_quantity` | Remaining unconsumed quantity |
| `unit_cost` | `NUMERIC(12, 2)` (`BigDecimal`) | Not null, `> 0` | Unit purchase cost for this batch |
| `created_at` | `TIMESTAMPTZ` | Not null | Primary FIFO sort key |

**Indexes & Constraints**:
- `idx_ingredient_batches_fifo`: `INDEX (ingredient_id, created_at ASC, id ASC)`
- `chk_batch_quantities`: `CHECK (initial_quantity > 0 AND remaining_quantity >= 0 AND remaining_quantity <= initial_quantity)`
- `chk_batch_unit_cost`: `CHECK (unit_cost > 0)`

### 3. Computed & Event Models

- **Computed `totalStock`**: `SUM(remaining_quantity)` across all batches of an ingredient (`0.000` when no batches exist or all are depleted).
- **`IngredientStockChangedEvent`**:
  - `UUID establishmentId`
  - `UUID ingredientId`
  - `BigDecimal newTotalStock`
  - `Instant occurredAt`

## State Transitions & Domain Invariants

```text
Ingredient Status:
  [Create] ---> ACTIVE <---(reactivate)--- DISCONTINUED
                  |                             ^
                  +------(discontinue)----------+
```

1. **Creation**:
   - `initialStock == 0`: creates `Ingredient(ACTIVE)`, `unitCost` is not required, `0` batches created.
   - `initialStock > 0`: requires `unitCost > 0`; creates `Ingredient(ACTIVE)` and `Batch #1(initial_quantity = initialStock, remaining_quantity = initialStock, unit_cost = unitCost)` atomically, then emits `IngredientStockChangedEvent`.
2. **Edit (`name`, `unit`)**:
   - `name` normalized (trimmed) and checked for case-insensitive uniqueness excluding self.
   - `unit` change is rejected (`409` / `400`) if `ingredient_batches` already contains any row for `ingredient_id`.
3. **Discontinue / Reactivate**:
   - Discontinuing sets `status = DISCONTINUED` while preserving all `ingredient_batches` untouched.
   - Reactivating sets `status = ACTIVE`.
   - Restock and manual stock adjustment are rejected while `status == DISCONTINUED`.
4. **Restock (`Ingresar stock`)**:
   - Requires `status == ACTIVE`, `quantity > 0`, `unitCost > 0`.
   - Inserts a new `IngredientBatch` and emits `IngredientStockChangedEvent`.
5. **Manual Stock Adjustment (`Ajustar stock`)**:
   - Requires `status == ACTIVE` and `targetStock >= 0`.
   - `targetStock == currentTotalStock`: no-op, returns current state.
   - `targetStock < currentTotalStock`: computes `toDeduct = currentTotalStock - targetStock` and iterates active batches (`remaining_quantity > 0`) ordered by `created_at ASC, id ASC`, deducting `min(batch.remaining_quantity, toDeduct)` until `toDeduct == 0`, then emits `IngredientStockChangedEvent`.
   - `targetStock > currentTotalStock`: requires `unitCost > 0`, computes `added = targetStock - currentTotalStock`, creates a new `IngredientBatch(added, added, unitCost)`, and emits `IngredientStockChangedEvent`.
