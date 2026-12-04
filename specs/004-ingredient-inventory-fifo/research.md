# Phase 0 Research: Ingredient Inventory and Initial Stock (FIFO)

**Feature**: `004-ingredient-inventory-fifo` | **Date**: 2026-12-04

## 1. FIFO Batch Concurrency & Locking Strategy

- **Decision**: Use pessimistic row-level locking (`@Lock(LockModeType.PESSIMISTIC_WRITE)` / PostgreSQL `SELECT ... FOR UPDATE`) on the target `Ingredient` row inside `@Transactional` service methods whenever stock or batches are mutated (restock, manual FIFO adjustment, or initial positive stock creation), paired with ordered batch retrieval (`created_at ASC, id ASC`).
- **Rationale**: Downward stock adjustments and future recipe-based deductions span multiple `ingredient_batches` rows. Locking the parent `Ingredient` row serializes concurrent mutations for the same ingredient without deadlocks across batches, guarantees strict FIFO depletion order, and prevents negative `remaining_quantity` or double-spending.
- **Alternatives Considered**:
  - *Optimistic locking (`@Version`) only*: Would require retry loops or surface frequent `409 Conflict` errors when multiple operations touch the same ingredient concurrently.
  - *Database triggers*: Harder to test in unit tests and splits domain invariants away from the Java service layer.

## 2. Numeric Precision for Quantities and Unit Costs

- **Decision**: Store `initial_quantity` and `remaining_quantity` as `NUMERIC(14, 3)` (`BigDecimal` scale 3) and `unit_cost` as `NUMERIC(12, 2)` (`BigDecimal` scale 2), enforcing positive/non-negative checks at both Java (`Bean Validation` + service invariants) and PostgreSQL (`CHECK` constraints) levels.
- **Rationale**: Supports fractional culinary measurements across closed units (`g`, `kg`, `ml`, `l`, `unidad`) without binary floating-point rounding drift, while `NUMERIC(12, 2)` matches standard currency precision for batch unit costs.
- **Alternatives Considered**:
  - *Integer-only quantities*: Cannot represent `0.5 kg` or `1.25 l` cleanly without forcing unit conversions.
  - *Double / Float*: Introduces floating-point precision errors during multi-batch FIFO subtraction.

## 3. Decoupling Stock Changes for Future Dish Availability (`FR-010`)

- **Decision**: Publish an internal Spring domain event `IngredientStockChangedEvent(UUID establishmentId, UUID ingredientId, BigDecimal newTotalStock)` via `ApplicationEventPublisher` inside the stock-mutating transaction (to be consumed via `@TransactionalEventListener` or listener in future `menu` modules).
- **Rationale**: Complies with Constitution Principle I (Modular Layered Monorepo) by keeping `inventory` decoupled from `menu` (which does not exist yet in Module 1) while guaranteeing future dish availability ("Agotado") and critical stock alerts react cleanly to every restock and manual adjustment.
- **Alternatives Considered**:
  - *Direct `MenuService` call*: Impossible without coupling `inventory` to `menu` and premature before Module 2/3.
  - *Polling*: Adds unnecessary database load and latency.

## 4. Unit of Measure Edit Guard & Discontinued Lifecycle

- **Decision**: Enforce `LOWER(name)` uniqueness per `establishment_id` via a functional unique index (`CREATE UNIQUE INDEX uq_ingredients_establishment_lower_name ON ingredients (establishment_id, LOWER(name))`), block `unit` changes whenever `ingredient_batches` contains at least one row for that ingredient, and block restocks/adjustments on `DISCONTINUED` ingredients until reactivated.
- **Rationale**: Prevents silent valuation mismatches (e.g., changing `kg` to `g` on existing batches) and accidental purchasing on retired ingredients while preserving historical batch records for future recipes and reports.
- **Alternatives Considered**:
  - *Automatic unit conversion on edit*: Error-prone across incompatible dimensions (e.g., `kg` to `unidad`).
  - *Allowing duplicate names once discontinued*: Prevents clean reactivation without name collisions.

## 5. Frontend Route Splitting, TanStack Query Caching & `impeccable` Governance

- **Decision**:
  - Enable `InventoryManagementSection.tsx` inside `AdminWorkspacePage.tsx` (`AdminSidebarNav.tsx` already defines the `inventory` item) using `staleTime: 30_000` with immediate cache updates (`setQueryData` / `invalidateQueries`) after every mutation.
  - Replace the `/kitchen` `StaffLandingShell` placeholder with a lazy-loaded `KitchenWorkspacePage.tsx` (`React.lazy` + `<Suspense>` in `App.tsx`) featuring prepared kitchen navigation (`Ingredientes` active + upcoming `Recetas` and `Pedidos` placeholders) and `staleTime: 0` on the chef's ingredient catalog query so admin stock updates appear in real time.
  - Design both UI surfaces following `impeccable` (`.agent/skills/impeccable/SKILL.md`), `DESIGN.md` ("Porcelana & Azul Real"), `.agents/rules/frontend.md` (Rules 1–9), `DM Sans` + `IBM Plex Mono` (`tabular-nums`), `@phosphor-icons/react`, and zero emojis.
- **Rationale**: Satisfies `.agents/rules/frontend.md` Rule #9 (fast initial bundle, instant admin tab switches, real-time kitchen visibility) and Constitution Principle VI (`impeccable`).
- **Alternatives Considered**:
  - *Eagerly importing `/kitchen` in `App.tsx`*: Increases initial bundle size for diner/auth routes.
  - *Using `staleTime: 30_000` on `/kitchen`*: Risks showing stale ingredient availability to chefs after admin stock updates.
