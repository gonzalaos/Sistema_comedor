# Feature Specification: Ingredient Inventory and Initial Stock (FIFO)

**Feature Branch**: `spec-004-ingredient-inventory-fifo`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Implement Module 1 of Sprint 2 ('Ingredient Inventory and Initial Stock') defined in Documentos/Cronograma.md, Documentos/Backlog_Administrador.md (user stories 4.1.1 and 4.1.2), and Documentos/Backlog_Chef.md (user story 2.1.1), working on a new feature branch created from sprint-2 (to be merged back into sprint-2 afterward)."

## Clarifications

### Session 2026-12-04

- Q: Should an administrator be allowed to change an ingredient's unit of measure after purchase batches have already been recorded for it? → A: Block unit of measure edits once the ingredient has any recorded batch (name edits remain allowed anytime).
- Q: Can an administrator add stock or perform manual stock adjustments on a discontinued ingredient, or must the ingredient be reactivated first? → A: Block restocking and manual stock adjustments on `Discontinued` ingredients; the administrator must reactivate the ingredient first.
- Q: Which ingredient status filter should be selected by default when an administrator opens the Inventory section? → A: Default to `Active` ingredients, with filter options for `Discontinued` and `All`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Manage Base Ingredient Catalog and Lifecycle (Priority: P1)

An establishment administrator opens the Inventory section of their administration workspace to create, search, filter, edit, discontinue, and reactivate base ingredients belonging exclusively to their establishment. Each ingredient tracks its name, closed unit of measure (`g`, `kg`, `ml`, `l`, `unidad`), status (`Active` or `Discontinued`), and total available stock computed across its chronological purchase batches.

**Why this priority**: Base ingredients are the foundational data required before stock can be replenished, recipes can be authored by chefs, or dish costs can be calculated by administrators.

**Independent Test**: Can be fully tested by an administrator creating an ingredient with `0` initial stock, creating another ingredient with positive initial stock and unit cost (automatically creating Batch #1), editing its name/unit, discontinuing it, filtering by status, and reactivating it, while verifying another establishment's inventory remains isolated.

**Acceptance Scenarios**:

1. **Given** an authenticated administrator in their establishment's Inventory section, **When** they create an ingredient with a unique name (case-insensitive within the establishment), a valid unit from the closed catalog, and initial stock equal to `0`, **Then** the system saves the ingredient as `Active` with `0` total stock and creates no purchase batch without requiring a unit cost.
2. **Given** an authenticated administrator creating a new ingredient, **When** they enter an initial stock greater than `0` and a unit cost greater than `0`, **Then** the system saves the ingredient as `Active` and atomically creates its first purchase batch (`Batch #1`) with that initial quantity and unit cost.
3. **Given** an authenticated administrator creating or editing an ingredient, **When** they enter a name that already exists in their establishment (regardless of letter casing, whether active or discontinued) or a unit cost `<= 0` when initial stock `> 0`, **Then** the system rejects the action with a clear Spanish validation message.
4. **Given** an active ingredient in the administrator's inventory, **When** the administrator edits its name or unit of measure, **Then** the updated attributes are saved and reflected immediately in the inventory list without altering existing batch history.
5. **Given** an active ingredient that is no longer used, **When** the administrator marks it as `Discontinued`, **Then** the ingredient remains visible under the discontinued filter with its historical batches intact, is excluded from the chef's active catalog, and can later be reactivated back to `Active` by the administrator.
6. **Given** an administrator inspecting the inventory list, **When** they view an ingredient row, **Then** the row displays the ingredient name, unit, total available stock, and status (without a summarized unit cost on the row), and expanding the ingredient reveals all of its batches with initial quantity, remaining quantity, unit cost, and entry date.

---

### User Story 2 - Replenish Stock and Perform Manual FIFO Stock Adjustments (Priority: P1)

An establishment administrator adds new stock purchases at their actual unit cost and performs manual stock adjustments (physical counts, shrinkage, or corrections) while preserving strict First-In, First-Out (FIFO) batch cost integrity.

**Why this priority**: Foodservice ingredient prices fluctuate between purchases; tracking separate purchase batches and deducting reductions in FIFO order ensures accurate inventory valuation and prevents mixing unit costs across deliveries.

**Independent Test**: Can be fully tested by adding two batches with different unit costs to an existing ingredient, adjusting total stock downward across a batch boundary (verifying the oldest batch is depleted first and the remainder is deducted from the second batch), and adjusting total stock upward with a required unit cost for the added difference.

**Acceptance Scenarios**:

1. **Given** an ingredient in the administrator's establishment, **When** the administrator records a stock restock ("Ingresar stock") with a positive quantity (`> 0`) and a positive unit cost (`> 0`), **Then** the system creates a new chronological batch and increases the ingredient's total available stock by that quantity without altering earlier batches' unit costs.
2. **Given** an ingredient with two active batches (`Batch #1`: 5 kg at $1,000/kg, `Batch #2`: 10 kg at $1,400/kg; total 15 kg), **When** the administrator adjusts the actual total stock downward to `8 kg`, **Then** the system deducts `7 kg` in strict FIFO order (depleting `Batch #1` to `0 kg` and reducing `Batch #2` to `8 kg` at $1,400/kg) in a single atomic operation.
3. **Given** an ingredient with `8 kg` total stock, **When** the administrator adjusts the total stock upward to `12 kg` and supplies a unit cost (`> 0`) for the `4 kg` difference, **Then** the system creates a new batch for `4 kg` at that unit cost and updates total stock to `12 kg`.
4. **Given** an administrator adjusting stock manually, **When** they enter a negative target stock (`< 0`), omit the unit cost on an upward adjustment, or enter a unit cost `<= 0` on a restock, **Then** the system rejects the change with a clear Spanish error message and leaves all batches unchanged.

---

### User Story 3 - View Read-Only Active Ingredient Catalog in Kitchen (Priority: P2)

A chef opens the kitchen workspace to browse and search the active ingredients available in their establishment, seeing each ingredient's name, unit of measure, total stock, and clear out-of-stock indicators without seeing purchase costs or administrative controls.

**Why this priority**: Chefs need real-time visibility into which active ingredients are available and which have zero stock before authoring recipes or planning kitchen prep, while keeping cost data and stock edits restricted to administrators.

**Independent Test**: Can be fully tested by logging in as a chef of an establishment that has active ingredients (with both positive and zero stock) and discontinued ingredients, verifying only active ingredients appear with search and `"Sin stock"` indicators, and confirming cost details and inventory mutations are absent and blocked.

**Acceptance Scenarios**:

1. **Given** an authenticated chef opening the kitchen workspace, **When** the ingredient catalog loads, **Then** the system displays only `Active` ingredients belonging to the chef's establishment, showing name, unit of measure, and total available stock, while excluding all `Discontinued` ingredients and hiding unit costs and batch purchase details.
2. **Given** an active ingredient whose total stock is `0`, **When** the chef views the catalog, **Then** the item displays a clear `"Sin stock"` visual indicator.
3. **Given** multiple active ingredients in the kitchen catalog, **When** the chef types a query into the search field, **Then** the catalog filters matching ingredients by name, and shows an explicit empty state when no ingredients match.
4. **Given** an administrator updates stock or discontinues an ingredient, **When** the chef refreshes or returns to the kitchen catalog, **Then** the updated stock availability and active list are reflected immediately.
5. **Given** an authenticated chef attempting to invoke any ingredient creation, editing, discontinuation, reactivation, restock, or stock adjustment action, **When** the request is evaluated, **Then** the system denies access.

---

### Edge Cases

- **Duplicate ingredient names with different casing or whitespace**: Creating `"tomate"` or `" Tomate "` when `"Tomate"` already exists (active or discontinued) in the same establishment is rejected; the same name in a different establishment is allowed.
- **Zero-cost or negative inputs**: Unit costs `<= 0` on initial positive stock, restocks, or upward adjustments are rejected; stock quantities `< 0` are rejected.
- **Exact depletion to zero**: Adjusting total stock to `0` depletes all active batches to `0` remaining quantity without deleting batch records, and marks the ingredient as `"Sin stock"` in the chef's catalog.
- **Depleted batches preserved for audit**: Batches whose remaining quantity reaches `0` remain visible in the administrator's expandable batch history with their initial quantity, `0` remaining quantity, unit cost, and entry date.
- **Cross-establishment access**: An administrator or chef from Establishment A cannot view, modify, restock, or adjust ingredients belonging to Establishment B.
- **Discontinued ingredient stock**: Discontinuing an ingredient preserves its existing batches and remaining quantities so reactivating it later restores its exact prior batch state; restocking and manual stock adjustments on a `Discontinued` ingredient are rejected until it is reactivated.
- **Unit edit after batch creation**: Attempting to change the unit of measure of an ingredient that already has at least one recorded batch (active or depleted) is rejected with a clear Spanish error message.
- **Unauthenticated or wrong-role users**: Diners and counter managers have no access to administration inventory or kitchen ingredient views.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow an authenticated `ADMIN` to create ingredients scoped to their own establishment with a required name, a required unit of measure from the closed set (`g`, `kg`, `ml`, `l`, `unidad`), and an initial stock `>= 0` (decimal precision supported).
- **FR-002**: System MUST enforce case-insensitive uniqueness of ingredient names within each establishment across both `Active` and `Discontinued` ingredients.
- **FR-003**: When creating an ingredient with initial stock equal to `0`, the system MUST save the ingredient as `Active` with `0` stock without requiring a unit cost or creating a batch; when initial stock is `> 0`, the system MUST require a unit cost `> 0` and atomically create the initial chronological batch.
- **FR-004**: System MUST allow an authenticated `ADMIN` to edit an existing ingredient's name within their establishment while preserving case-insensitive name uniqueness, and allow editing its unit of measure only when no purchase batches have been recorded for that ingredient.
- **FR-005**: System MUST allow an authenticated `ADMIN` to discontinue an `Active` ingredient (`DISCONTINUED`) without deleting its historical batch records, and to reactivate a `DISCONTINUED` ingredient back to `Active`.
- **FR-006**: System MUST allow an authenticated `ADMIN` to filter their establishment's inventory by status (`Active` selected by default, with options for `Discontinued` and `All`) and search by ingredient name.
- **FR-007**: System MUST display each ingredient row in the administration inventory with its name, unit of measure, total available stock (sum of remaining batch quantities), and status—without displaying a summarized unit cost on the row—and provide an expandable detail view listing all batches (initial quantity, remaining quantity, unit cost, and entry date).
- **FR-008**: System MUST allow an authenticated `ADMIN` to add a new stock batch ("Ingresar stock") to an `Active` ingredient with quantity `> 0` and unit cost `> 0`, preserving chronological FIFO ordering, and reject restocking on `Discontinued` ingredients.
- **FR-009**: System MUST allow an authenticated `ADMIN` to adjust total stock manually (`>= 0`) on an `Active` ingredient, rejecting negative values (`< 0`) and adjustments on `Discontinued` ingredients with a clear Spanish error message:
  - Downward adjustments MUST deduct the difference atomically in strict FIFO order starting from the oldest batch with `remaining_quantity > 0`.
  - Upward adjustments MUST require a unit cost `> 0` for the added difference and create a new batch so no stock exists without an associated unit cost.
- **FR-010**: System MUST prepare the inventory domain so stock updates can trigger dish availability re-evaluation in subsequent modules.
- **FR-011**: System MUST provide an authenticated `CHEF` with a read-only catalog of `Active` ingredients for their own establishment, displaying name, unit of measure, total available stock, name search, and a `"Sin stock"` indicator whenever total stock equals `0`.
- **FR-012**: System MUST exclude `Discontinued` ingredients, unit costs, and internal purchase batch details from the chef's catalog, and MUST deny (`Forbidden`) any attempt by a `CHEF` (or non-`ADMIN` role) to create, edit, discontinue, reactivate, restock, or adjust inventory.
- **FR-013**: System MUST enforce strict establishment isolation on all inventory reads and writes so users can never view or modify another establishment's ingredients or batches.
- **FR-014**: All user-facing UI copy, status labels, empty/loading/error states, and validation messages MUST be in Spanish, with zero emojis.

### Key Entities

- **Ingredient**: Base raw material belonging to a single establishment. Key attributes: unique identifier, establishment ownership, name (unique case-insensitively per establishment), unit of measure (`g`, `kg`, `ml`, `l`, `unidad`), status (`Active`, `Discontinued`), and computed total stock (sum of remaining quantities across its batches).
- **Ingredient Batch**: Chronological stock lot belonging to a single ingredient, preserving purchase cost integrity. Key attributes: unique identifier, parent ingredient, initial quantity (`> 0`), remaining quantity (`>= 0`), unit cost (`> 0`), and entry timestamp used for strict FIFO ordering.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An administrator can create a new ingredient (with or without initial stock) and see it reflected in their establishment's inventory list in under 30 seconds on their first attempt.
- **SC-002**: 100% of downward manual stock adjustments spanning multiple batches deplete the oldest active batches first so total remaining stock and per-batch remaining quantities match the expected FIFO allocation with zero rounding or negative-balance discrepancies.
- **SC-003**: 100% of unauthorized cross-role inventory mutations (such as a chef attempting to edit stock) and cross-establishment access attempts are blocked before modifying any inventory data.
- **SC-004**: Chefs can search and inspect active ingredient availability in the kitchen catalog and identify out-of-stock items (`"Sin stock"`) within 2 seconds of opening or searching the catalog, with zero discontinued ingredients or purchase costs exposed.
- **SC-005**: All user-facing flows (loading, empty, error, validation, batch inspection, restocking, FIFO adjustment, and kitchen catalog) function cleanly across desktop and mobile viewports with full keyboard navigation.

## Assumptions

- Existing staff authentication, role routing (`/admin` for `ADMIN`, `/kitchen` for `CHEF`), and establishment context resolution from Sprint 1 remain active and unchanged.
- Recipes and dish cost evaluation belong to subsequent Sprint 2 modules; stock-change hooks for dish availability are designed cleanly without requiring dish entities to exist yet.
- Chronological FIFO ordering is determined strictly by batch entry timestamp (and creation sequence tie-breaker); batch expiration dates are out of scope for Module 1.
- All user-facing currency values for batch unit costs represent the establishment's local currency formatted clearly for Spanish-speaking staff.
