---

description: "Autonomous milestone TDD task list for feature 004 (Ingredient Inventory and Initial Stock FIFO)"
---

# Tasks: Ingredient Inventory and Initial Stock (FIFO)

**Input**: Design documents from `/specs/004-ingredient-inventory-fifo/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/inventory-api.md`, `quickstart.md`, `.specify/memory/constitution.md`, `AGENTS.md`, `.agents/rules/frontend.md`

**Tests**: Mandatory strict Test-First (TDD) per Constitution Principle II. Every behavioral unit MUST follow Red (write automated test file and verify failure) -> Green (implement production code) -> Refactor.

**Organization & Milestone Workflow (Constitution Principle VII)**:

- No monorepo bootstrap Setup phase is needed (`backend/` and `frontend/` already exist from Sprint 1). Execution starts with **Phase 1: Foundational**, continues with vertical-slice User Stories (**Phase 2: `US1`**, **Phase 3: `US2`**, **Phase 4: `US3`**), and concludes with **Phase 5: Polish & Cross-Cutting Verification**.
- **Strict Sequential Execution**: All `[P]` parallel markers are omitted. Tasks execute strictly sequentially in Red -> Green order with 1:1 atomic Git commits referencing their corresponding phase/story GitHub Issue (created via `/speckit-taskstoissues`).
- **Milestone Checkpoints**: Execution pauses at each phase checkpoint to present a consolidated pedagogical report in Spanish and await confirmation before starting the next phase.
- **Dev Seed Policy**: `DevSeedInitializer` MUST NOT be modified; local databases remain empty of seeded ingredients until created via UI/API.

## Format: `[TaskID] [Story?] Description with exact file path`

- **[Story]**: Included ONLY in User Story phases (`[US1]`, `[US2]`, `[US3]`). Omitted in Foundational (Phase 1) and Polish (Phase 5).
- **Exact File Path**: Every task targets one concrete file path under `backend/` or `frontend/`.

---

## Phase 1: Foundational (Blocking Prerequisites)

**Purpose**: Establish Flyway `V4` PostgreSQL schema (`ingredients` and `ingredient_batches`), `inventory` domain models/enums/event/repositories/DTOs, shared frontend API client (`inventoryApi.ts`), `React.lazy` route wiring for `/kitchen`, and `impeccable` `craft-floor.md` pre-edit verification.

**CRITICAL**: All Phase 1 tasks MUST complete sequentially before Phase 2 (`US1`).

### Backend Schema, Entities, Repositories & DTOs

- [X] T001 Create Flyway migration `V4__ingredient_inventory_fifo.sql` creating `ingredients` (`Ingredient.id`, `Ingredient.establishmentId`, `Ingredient.name`, `Ingredient.unit`, `Ingredient.status`, `Ingredient.createdAt`, `Ingredient.updatedAt`, `uq_ingredients_establishment_lower_name`, `idx_ingredients_establishment_status`) and `ingredient_batches` (`IngredientBatch.id`, `IngredientBatch.ingredientId`, `IngredientBatch.initialQuantity`, `IngredientBatch.remainingQuantity`, `IngredientBatch.unitCost`, `IngredientBatch.createdAt`, `idx_ingredient_batches_fifo`, `chk_batch_quantities`, `chk_batch_unit_cost`) per `data-model.md` in `backend/src/main/resources/db/migration/V4__ingredient_inventory_fifo.sql`
- [X] T002 Create `IngredientUnit` enum mapping `GRAM` (`g`), `KILOGRAM` (`kg`), `MILLILITER` (`ml`), `LITER` (`l`), and `UNIT` (`unidad`) with JSON serialization/deserialization per `data-model.md` (`Ingredient.unit`) in `backend/src/main/java/com/comedor/inventory/model/IngredientUnit.java`
- [X] T003 Create `IngredientStatus` enum (`ACTIVE`, `DISCONTINUED`) per `data-model.md` (`Ingredient.status`) in `backend/src/main/java/com/comedor/inventory/model/IngredientStatus.java`
- [X] T004 Create `Ingredient` JPA entity mapping `Ingredient.id`, `Ingredient.establishmentId`, `Ingredient.name`, `Ingredient.unit`, `Ingredient.status`, `Ingredient.createdAt`, and `Ingredient.updatedAt` per `data-model.md` in `backend/src/main/java/com/comedor/inventory/model/Ingredient.java`
- [X] T005 Create `IngredientBatch` JPA entity mapping `IngredientBatch.id`, `IngredientBatch.ingredientId`, `IngredientBatch.initialQuantity`, `IngredientBatch.remainingQuantity`, `IngredientBatch.unitCost`, and `IngredientBatch.createdAt` per `data-model.md` in `backend/src/main/java/com/comedor/inventory/model/IngredientBatch.java`
- [X] T006 Create `IngredientStockChangedEvent` domain event record (`establishmentId`, `ingredientId`, `newTotalStock`, `occurredAt`) per `data-model.md` in `backend/src/main/java/com/comedor/inventory/model/IngredientStockChangedEvent.java`
- [X] T007 Create `IngredientRepository` with establishment-scoped queries, case-insensitive name uniqueness checks (`Ingredient.establishmentId`, `Ingredient.name`, `Ingredient.status`), and `@Lock(LockModeType.PESSIMISTIC_WRITE)` lookup per `data-model.md` and `research.md` in `backend/src/main/java/com/comedor/inventory/repository/IngredientRepository.java`
- [X] T008 Create `IngredientBatchRepository` with FIFO-ordered batch queries (`IngredientBatch.ingredientId`, `IngredientBatch.createdAt`, `IngredientBatch.id`, `IngredientBatch.remainingQuantity`) and existence check per `data-model.md` in `backend/src/main/java/com/comedor/inventory/repository/IngredientBatchRepository.java`
- [X] T009 Create `IngredientBatchDto` record (`id`, `initialQuantity`, `remainingQuantity`, `unitCost`, `createdAt`) per `contracts/inventory-api.md` in `backend/src/main/java/com/comedor/inventory/dto/IngredientBatchDto.java`
- [X] T010 Create `AdminIngredientDto` response record (`id`, `name`, `unit`, `status`, `totalStock`, `hasBatches`, `batches`) per `contracts/inventory-api.md` in `backend/src/main/java/com/comedor/inventory/dto/AdminIngredientDto.java`
- [X] T011 Create `CreateIngredientRequest` record with Jakarta Bean Validation (`name`, `unit`, `initialStock`, `unitCost`) per `contracts/inventory-api.md` in `backend/src/main/java/com/comedor/inventory/dto/CreateIngredientRequest.java`
- [X] T012 Create `UpdateIngredientRequest` record with Jakarta Bean Validation (`name`, `unit`) per `contracts/inventory-api.md` in `backend/src/main/java/com/comedor/inventory/dto/UpdateIngredientRequest.java`
- [X] T013 Create `AddIngredientBatchRequest` record with Jakarta Bean Validation (`quantity`, `unitCost`) per `contracts/inventory-api.md` in `backend/src/main/java/com/comedor/inventory/dto/AddIngredientBatchRequest.java`
- [X] T014 Create `AdjustIngredientStockRequest` record with Jakarta Bean Validation (`targetStock`, `unitCost`) per `contracts/inventory-api.md` in `backend/src/main/java/com/comedor/inventory/dto/AdjustIngredientStockRequest.java`
- [X] T015 Create `KitchenIngredientDto` read-only response record (`id`, `name`, `unit`, `totalStock`) excluding costs and batches per `contracts/inventory-api.md` in `backend/src/main/java/com/comedor/inventory/dto/KitchenIngredientDto.java`

### Frontend Shared API Client, Lazy Route Wiring & Impeccable Pre-Edit Gate

- [X] T016 Create shared inventory API client and TypeScript types (`AdminIngredient`, `IngredientBatch`, `KitchenIngredient`, `IngredientUnit`, `IngredientStatus`, CRUD/restock/adjust/kitchen functions) per `contracts/inventory-api.md` in `frontend/src/services/inventoryApi.ts`
- [X] T017 Create initial `KitchenWorkspacePage` shell stub so `React.lazy` compiles cleanly prior to `US3` TDD in `frontend/src/kitchen/KitchenWorkspacePage.tsx`
- [X] T018 Update `frontend/src/App.tsx` to lazy-load `KitchenWorkspacePage` with `React.lazy` inside `<Suspense>` on `/kitchen` and `/preview/kitchen` per `.agents/rules/frontend.md` Rule #9 in `frontend/src/App.tsx`
- [X] T019 Verify `.agent/skills/impeccable/reference/craft-floor.md` checklist and run `backend` + `frontend` compilation baseline before starting User Stories in `specs/004-ingredient-inventory-fifo/plan.md`

**Milestone Checkpoint 1**: Pause, verify Flyway/JPA compilation and Vite lazy-route build, present consolidated Spanish report, and await confirmation before Phase 2 (`US1`).

---

## Phase 2: User Story 1 - Manage Base Ingredient Catalog and Lifecycle (`Admin 4.1.1`) (Priority: P1) 🎯 MVP

**Goal**: Enable `ADMIN` users to list, search, filter (`ACTIVE` default, `DISCONTINUED`, `ALL`), create (with `initialStock = 0` or `> 0` creating Batch #1), edit (`name` and `unit`, blocking `unit` changes once batches exist), discontinue, reactivate, and expand batch history for ingredients isolated to their `establishment_id`.

**Independent Test**: An `ADMIN` creates an ingredient with `0` stock (no batch) and another with `> 0` stock and `unitCost > 0` (Batch #1 created), edits name/unit appropriately, discontinues and reactivates it, expands batches without row-level `unitCost`, and verifies `CHEF` / other-establishment requests are denied or isolated.

### Backend Tests & Implementation (Red -> Green)

- [X] T020 [US1] Write failing unit tests in `InventoryServiceTest` covering create (`initialStock == 0` vs `> 0` with Batch #1 + `IngredientStockChangedEvent`), case-insensitive duplicate name rejection, edit (`unit` blocked when `hasBatches == true`), filter/search (`ACTIVE` default), discontinue/reactivate preserving batches, and establishment isolation in `backend/src/test/java/com/comedor/inventory/service/InventoryServiceTest.java`
- [X] T021 [US1] Implement `InventoryService` methods for `listAdminIngredients`, `createIngredient`, `updateIngredient`, `discontinueIngredient`, and `reactivateIngredient` with `establishment_id` isolation and `IngredientStockChangedEvent` publication in `backend/src/main/java/com/comedor/inventory/service/InventoryService.java`
- [X] T022 [US1] Write failing MockMvc contract and RBAC tests in `AdminInventoryControllerTest` covering `GET`, `POST`, `PUT`, `PATCH .../discontinue`, `PATCH .../reactivate`, validation errors (`400`/`409`), and `403 Forbidden` for `CHEF`/`DINER` in `backend/src/test/java/com/comedor/inventory/controller/AdminInventoryControllerTest.java`
- [X] T023 [US1] Implement `AdminInventoryController` endpoints (`GET`, `POST`, `PUT`, `PATCH .../discontinue`, `PATCH .../reactivate`) extracting `establishmentId` from `AuthenticatedUser` in `backend/src/main/java/com/comedor/inventory/controller/AdminInventoryController.java`

### Frontend Tests & Implementation (Red -> Green)

- [X] T024 [US1] Write failing Vitest + RTL tests in `InventoryManagementSection.test.tsx` covering loading/empty/error states, default `ACTIVE` filter + `DISCONTINUED`/`ALL` switching, name search, create form (`initialStock = 0` hides/skips `unitCost`; `> 0` requires `unitCost > 0`), edit modal (disabling/blocking `unit` when `hasBatches`), discontinue/reactivate actions, and expandable batch detail (no unit cost on summary row) in `frontend/src/admin/InventoryManagementSection.test.tsx`
- [X] T025 [US1] Implement `InventoryManagementSection.tsx` with `impeccable` ("Porcelana & Azul Real"), `staleTime: 30_000`, immediate `setQueryData`/`invalidateQueries` updates, summary rows (`name`, `unit`, `totalStock`, `status`), expandable batch table, and create/edit/discontinue/reactivate dialogs in `frontend/src/admin/InventoryManagementSection.tsx`
- [X] T026 [US1] Write failing test assertion in `AdminWorkspacePage.test.tsx` verifying selecting the `Inventario` tab renders `InventoryManagementSection` instead of a placeholder in `frontend/src/admin/AdminWorkspacePage.test.tsx`
- [X] T027 [US1] Update `AdminWorkspacePage.tsx` to render `InventoryManagementSection` when `activeTab === 'inventory'` in `frontend/src/admin/AdminWorkspacePage.tsx`

**Milestone Checkpoint 2**: Pause, run backend + frontend test suites, present consolidated Spanish report for `US1`, and await confirmation before Phase 3 (`US2`).

---

## Phase 3: User Story 2 - Replenish Stock and Perform Manual FIFO Stock Adjustments (`Admin 4.1.2`) (Priority: P1)

**Goal**: Enable `ADMIN` users to add new purchase batches ("Ingresar stock") and perform manual stock adjustments ("Ajustar stock") on `ACTIVE` ingredients with atomic strict-FIFO downward depletion, upward batch creation requiring `unitCost > 0`, negative value rejection, and `DISCONTINUED` movement blocking.

**Independent Test**: Add two batches at different costs (`5 kg @ $1,000`, `10 kg @ $1,400`), adjust stock downward to `8 kg` verifying Batch #1 drops to `0` and Batch #2 drops to `8`, adjust upward to `12 kg` with `unitCost = $1,500` creating Batch #3 (`4 kg`), and verify `< 0` and `DISCONTINUED` adjustments are rejected.

### Backend Tests & Implementation (Red -> Green)

- [X] T028 [US2] Write failing unit tests in `InventoryServiceTest` covering `addIngredientBatch` (`quantity > 0`, `unitCost > 0`), `adjustIngredientStock` downward across multiple FIFO batches (`created_at ASC, id ASC`), exact depletion to `0`, upward adjustment creating a new batch (`unitCost > 0`), no-op when equal, rejection of `< 0` and `DISCONTINUED` ingredients, and `IngredientStockChangedEvent` emission in `backend/src/test/java/com/comedor/inventory/service/InventoryServiceTest.java`
- [X] T029 [US2] Implement `@Transactional` `addIngredientBatch` and `adjustIngredientStock` in `InventoryService.java` using `PESSIMISTIC_WRITE` row locking on `Ingredient` and strict FIFO batch allocation in `backend/src/main/java/com/comedor/inventory/service/InventoryService.java`
- [X] T030 [US2] Write failing MockMvc tests in `AdminInventoryControllerTest` for `POST /api/v1/admin/ingredients/{id}/batches` and `PATCH /api/v1/admin/ingredients/{id}/stock` covering `201`/`200`, `400` (`< 0` / missing `unitCost`), `404`, `409` (`DISCONTINUED`), and `403` (`CHEF`) in `backend/src/test/java/com/comedor/inventory/controller/AdminInventoryControllerTest.java`
- [X] T031 [US2] Implement `POST /api/v1/admin/ingredients/{ingredientId}/batches` and `PATCH /api/v1/admin/ingredients/{ingredientId}/stock` in `AdminInventoryController.java` in `backend/src/main/java/com/comedor/inventory/controller/AdminInventoryController.java`

### Frontend Tests & Implementation (Red -> Green)

- [X] T032 [US2] Write failing Vitest + RTL tests in `InventoryManagementSection.test.tsx` covering "Ingresar stock" modal/inline flow, "Ajustar stock" downward (no `unitCost` required), upward (dynamically requiring `unitCost > 0`), negative stock validation in Spanish, disabled actions on `DISCONTINUED` rows, and immediate cache updates in `frontend/src/admin/InventoryManagementSection.test.tsx`
- [X] T033 [US2] Implement "Ingresar stock" and "Ajustar stock" flows with immediate TanStack Query cache updates (`['admin', 'ingredients']` and `['kitchen', 'ingredients']`) in `frontend/src/admin/InventoryManagementSection.tsx`

**Milestone Checkpoint 3**: Pause, run backend + frontend test suites, present consolidated Spanish report for `US2`, and await confirmation before Phase 4 (`US3`).

---

## Phase 4: User Story 3 - View Read-Only Active Ingredient Catalog in Kitchen (`Chef 2.1.1`) (Priority: P2)

**Goal**: Provide `CHEF` users with a dedicated, lazy-loaded `/kitchen` workspace (`Ingredientes` active + prepared upcoming `Recetas` and `Pedidos` navigation) showing read-only `ACTIVE` ingredients of their establishment (`name`, `unit`, `totalStock`, `"Sin stock"` badge when `0`, search by name, `staleTime: 0`) with zero cost or batch exposure.

**Independent Test**: Authenticate as `CHEF`, open `/kitchen`, verify `ACTIVE` ingredients load with `staleTime: 0`, `"Sin stock"` badge renders on `0` stock items, `DISCONTINUED` items and purchase costs/batches are absent, search filters by name, and admin mutations remain blocked.

### Backend Tests & Implementation (Red -> Green)

- [X] T034 [US3] Write failing unit tests in `InventoryServiceTest` for `listKitchenIngredients` verifying `ACTIVE`-only filtering, `establishment_id` isolation, name search (`q`), and absence of cost/batch fields in `backend/src/test/java/com/comedor/inventory/service/InventoryServiceTest.java`
- [X] T035 [US3] Implement `listKitchenIngredients` in `InventoryService.java` mapping active establishment ingredients to `KitchenIngredientDto` in `backend/src/main/java/com/comedor/inventory/service/InventoryService.java`
- [X] T036 [US3] Write failing MockMvc tests in `KitchenInventoryControllerTest` verifying `GET /api/v1/kitchen/ingredients` allows `ROLE_CHEF`, filters by `q`, omits `unitCost`/`batches`, and denies `DINER`/`COUNTER_MANAGER`/`ADMIN` (`403`) in `backend/src/test/java/com/comedor/inventory/controller/KitchenInventoryControllerTest.java`
- [X] T037 [US3] Implement `KitchenInventoryController` (`GET /api/v1/kitchen/ingredients`) extracting `establishmentId` from `AuthenticatedUser` in `backend/src/main/java/com/comedor/inventory/controller/KitchenInventoryController.java`

### Frontend Tests & Implementation (Red -> Green)

- [X] T038 [US3] Write failing Vitest + RTL tests in `KitchenWorkspacePage.test.tsx` covering loading/empty/error states, active navigation (`Ingredientes` active + `Recetas`/`Pedidos` upcoming badges), rendering active ingredients (`name`, `unit`, `totalStock`), `"Sin stock"` badge when `totalStock === 0`, name search filtering, zero cost/mutation UI, and `staleTime: 0` refetching in `frontend/src/kitchen/KitchenWorkspacePage.test.tsx`
- [X] T039 [US3] Implement `KitchenWorkspacePage.tsx` under `impeccable` ("Porcelana & Azul Real") with prepared kitchen navigation, `staleTime: 0` TanStack Query hook, search bar, `"Sin stock"` semantic badge, and full keyboard accessibility in `frontend/src/kitchen/KitchenWorkspacePage.tsx`

**Milestone Checkpoint 4**: Pause, run backend + frontend test suites, present consolidated Spanish report for `US3`, and await confirmation before Phase 5 (Polish).

---

## Phase 5: Polish & Cross-Cutting Verification

**Purpose**: Close frontend surfaces with `impeccable` (`critique`, `audit`, `polish` + zero detector flags) and run complete backend + frontend verification gates (`mvn test`, `vitest run`, `vite build` lazy chunk check, and `quickstart.md` scenarios).

- [X] T040 Run `impeccable` `critique`, `audit`, and `polish` across `frontend/src/admin/InventoryManagementSection.tsx` and `frontend/src/kitchen/KitchenWorkspacePage.tsx` (fixing any contrast, keyboard focus, token, or copy issues) in `frontend/src/kitchen/KitchenWorkspacePage.tsx`
- [X] T041 Run `impeccable` detector check (`npx impeccable detect --json` or repository equivalent) ensuring zero violations across `frontend/src/admin/` and `frontend/src/kitchen/` in `frontend/src/admin/InventoryManagementSection.tsx`
- [X] T042 Run full backend test suite (`./backend/mvnw -B -f backend/pom.xml test -Daether.syncContext.named.factory=noop`) and verify 0 failures/errors/skipped tests in `backend/pom.xml`
- [X] T043 Run full frontend test suite and production build (`npm --prefix frontend test -- --run && npm --prefix frontend run build`), verifying `KitchenWorkspacePage` emits as a separate lazy chunk in `frontend/src/App.tsx`
- [X] T044 Validate all `quickstart.md` scenarios and confirm `git status` is clean before merging `spec-004-ingredient-inventory-fifo` into `sprint-2` in `specs/004-ingredient-inventory-fifo/quickstart.md`

**Milestone Checkpoint 5**: Present final Spanish summary of all 44 completed tasks, test/build results, and merge readiness (`spec-004-ingredient-inventory-fifo` -> `sprint-2`).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Foundational)**: Starts immediately; blocks all User Story phases.
- **Phase 2 (`US1`, P1 — `Admin 4.1.1`)**: Depends on Phase 1 completion. Delivers MVP base catalog & batch inspection.
- **Phase 3 (`US2`, P1 — `Admin 4.1.2`)**: Depends on Phase 2 (`US1`) completion (`InventoryService`, `AdminInventoryController`, and `InventoryManagementSection` foundation).
- **Phase 4 (`US3`, P2 — `Chef 2.1.1`)**: Depends on Phase 1 (and logically builds on ingredients/batches created in `US1`/`US2`).
- **Phase 5 (Polish)**: Depends on Phases 2, 3, and 4 completion.

### Sequential Execution Strategy (Constitution Principle VII)

- Execute strictly in task order (`T001` -> `T044`) without `[P]` parallelization.
- Within every behavioral unit: **Red** (write test + verify failure) -> **Green** (implement production code + verify pass) -> **Refactor** -> **1:1 Atomic Git Commit**.
- **Suggested MVP Scope**: Completing **Phase 1 + Phase 2 (`US1`)** delivers an independently testable, establishment-isolated ingredient catalog with initial batch creation and expandable batch inspection.
