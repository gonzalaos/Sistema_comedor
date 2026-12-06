---

description: "Autonomous milestone TDD task list for feature 005 (Dish Profiles and Recipe Creation in Kitchen)"
---

# Tasks: Dish Profiles and Recipe Creation in Kitchen

**Input**: Design documents from `/specs/005-kitchen-dish-recipes/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/menu-api.md`, `quickstart.md`, `.specify/memory/constitution.md`, `AGENTS.md`, `.agents/rules/frontend.md`

**Tests**: Mandatory strict Test-First (TDD) per Constitution Principle II. Every behavioral unit MUST follow Red (write failing automated test first and verify failure) -> Green (implement production code) -> Refactor.

**Organization & Milestone Workflow (Constitution Principle VII)**:

- No monorepo bootstrap Setup phase is needed (`backend/` and `frontend/` already exist from Sprint 1 and Sprint 2 Module 1). Execution starts with **Phase 1: Foundational**, continues with vertical-slice User Stories (**Phase 2: `US1`**, **Phase 3: `US2`**, **Phase 4: `US3`**), and concludes with **Phase 5: Polish & Cross-Cutting Verification**.
- **Selective Parallelism (`[P]`)**: Tasks marked `[P]` identify genuinely independent file boundaries with zero compile-time or behavioral dependencies within the same phase (useful for multi-agent or parallel authoring). Single-agent `/speckit-implement` runs MUST still execute sequentially in strict Red -> Green TDD order with 1:1 commits per Constitution Principle VII.
- **Atomic 1:1 Git Commit Discipline**: Every completed task produces a 1:1 atomic commit referencing its phase/story GitHub Issue (generated via `/speckit-taskstoissues`).
- **Milestone Checkpoints**: Execution pauses at each phase checkpoint to present a consolidated pedagogical report in Spanish and await confirmation before starting the next phase.
- **Dev Seed Policy**: `DevSeedInitializer` MUST NOT be modified; local databases remain empty of seeded dishes until created via UI/API.

## Format: `[TaskID] [P?] [Story?] Description with exact file path`

- **[P]**: Optional parallelizable marker (independent files within the same phase, respecting Red -> Green TDD order).
- **[Story]**: Included ONLY in User Story phases (`[US1]`, `[US2]`, `[US3]`). Omitted in Foundational (Phase 1) and Polish (Phase 5).
- **Exact File Path**: Every task targets one concrete file path under `backend/`, `frontend/`, or `specs/`.

---

## Phase 1: Foundational (Blocking Prerequisites)

**Purpose**: Establish Flyway `V5` PostgreSQL schema (`dish_images`, `dishes`, `dish_ingredients`), multipart limits, `com.comedor.menu` models/enum/repositories/DTOs, decoupled image storage and public media serving (`com.comedor.shared.storage`) with Red -> Green TDD coverage, `SecurityConfig` and `GlobalExceptionHandler` updates, frontend `FormData` + `resolveMediaUrl` client support, `dishApi.ts`, and the `impeccable` `craft-floor.md` pre-edit check.

**CRITICAL**: All Phase 1 tasks MUST complete before Phase 2 (`US1`).

### Backend Schema, Multipart Config, Menu Entities, Repositories & DTOs

- [ ] T001 Create Flyway migration `V5__kitchen_dish_recipes.sql` defining `dish_images` (`DishImage.id`, `DishImage.contentType`, `DishImage.sizeBytes`, `DishImage.data`, `DishImage.createdAt`), `dishes` (`Dish.id`, `Dish.establishmentId`, `Dish.name`, `Dish.description`, `Dish.photoImageId`, `Dish.status`, `Dish.createdAt`, `Dish.updatedAt`, `uq_dishes_establishment_lower_name`, `idx_dishes_establishment_status`), and `dish_ingredients` (`DishIngredient.id`, `DishIngredient.dishId`, `DishIngredient.ingredientId`, `DishIngredient.quantity`, `uq_dish_ingredients_dish_ingredient`, `idx_dish_ingredients_dish`, `idx_dish_ingredients_ingredient`) per `data-model.md` in `backend/src/main/resources/db/migration/V5__kitchen_dish_recipes.sql`
- [ ] T002 [P] Configure Spring multipart upload limits (`spring.servlet.multipart.max-file-size=6MB`, `max-request-size=7MB`) per `research.md` in `backend/src/main/resources/application.yml`
- [ ] T003 [P] Create `DishStatus` enum (`DRAFT`, `PENDING_REVIEW`, `PUBLISHED`, `NEEDS_CORRECTION`) per `data-model.md` (`Dish.status`) in `backend/src/main/java/com/comedor/menu/model/DishStatus.java`
- [ ] T004 Create `Dish` JPA entity mapping `Dish.id`, `Dish.establishmentId`, `Dish.name`, `Dish.description`, `Dish.photoImageId`, `Dish.status`, `Dish.createdAt`, and `Dish.updatedAt` with lifecycle helpers (`isDraft`, `isPendingReview`, `submitForReview`) per `data-model.md` in `backend/src/main/java/com/comedor/menu/model/Dish.java`
- [ ] T005 [P] Create `DishIngredient` JPA entity mapping `DishIngredient.id`, `DishIngredient.dishId`, `DishIngredient.ingredientId`, and `DishIngredient.quantity` per `data-model.md` in `backend/src/main/java/com/comedor/menu/model/DishIngredient.java`
- [ ] T006 Create `DishRepository` with establishment-scoped listing/search/status filters, lookup by `(id, establishmentId)`, and case-insensitive trimmed name uniqueness checks (`Dish.establishmentId`, `Dish.name`, `Dish.status`) per `data-model.md` in `backend/src/main/java/com/comedor/menu/repository/DishRepository.java`
- [ ] T007 Create `DishIngredientRepository` with queries by `DishIngredient.dishId` and bulk delete by `dishId` per `data-model.md` in `backend/src/main/java/com/comedor/menu/repository/DishIngredientRepository.java`
- [ ] T008 [P] Create `CreateDishRequest` record with Jakarta Bean Validation for `Dish.name` and `Dish.description` per `data-model.md` and `contracts/menu-api.md` in `backend/src/main/java/com/comedor/menu/dto/CreateDishRequest.java`
- [ ] T009 [P] Create `UpdateDishRequest` record with Jakarta Bean Validation for `Dish.name` and `Dish.description` per `data-model.md` and `contracts/menu-api.md` in `backend/src/main/java/com/comedor/menu/dto/UpdateDishRequest.java`
- [ ] T010 [P] Create `RecipeIngredientInput` record (`ingredientId`, `quantity`) with Jakarta Bean Validation for `DishIngredient.ingredientId` and `DishIngredient.quantity` per `data-model.md` and `contracts/menu-api.md` in `backend/src/main/java/com/comedor/menu/dto/RecipeIngredientInput.java`
- [ ] T011 Create `ReplaceDishIngredientsRequest` record wrapping `List<RecipeIngredientInput>` per `contracts/menu-api.md` in `backend/src/main/java/com/comedor/menu/dto/ReplaceDishIngredientsRequest.java`
- [ ] T012 [P] Create `KitchenDishIngredientDto` record (`ingredientId`, `ingredientName`, `unit`, `unitLabel`, `quantity`, `ingredientStatus`, `totalStock`, `outOfStock`) excluding costs and batches per `contracts/menu-api.md` in `backend/src/main/java/com/comedor/menu/dto/KitchenDishIngredientDto.java`
- [ ] T013 [P] Create `KitchenDishSummaryDto` record (`id`, `name`, `description`, `status`, `photoUrl`, `ingredientCount`, `hasDiscontinuedIngredients`, `hasOutOfStockIngredients`, `updatedAt`) excluding costs and prices per `contracts/menu-api.md` in `backend/src/main/java/com/comedor/menu/dto/KitchenDishSummaryDto.java`
- [ ] T014 Create `KitchenDishDetailDto` record (`id`, `name`, `description`, `status`, `photoUrl`, `ingredients`, `createdAt`, `updatedAt`) excluding costs and prices per `contracts/menu-api.md` in `backend/src/main/java/com/comedor/menu/dto/KitchenDishDetailDto.java`

### Backend Decoupled Image Storage, Media Serving & Security/Exception Wiring (Red -> Green)

- [ ] T015 [P] Create `StoredImage` immutable record (`id`, `contentType`, `sizeBytes`, `data`) per `data-model.md` in `backend/src/main/java/com/comedor/shared/storage/StoredImage.java`
- [ ] T016 Create `ImageStorageService` port interface (`store`, `findById`, `delete`) per Constitution Principle I and `research.md` in `backend/src/main/java/com/comedor/shared/storage/ImageStorageService.java`
- [ ] T017 [P] Create `DishImage` JPA entity mapping `DishImage.id`, `DishImage.contentType`, `DishImage.sizeBytes`, `DishImage.data`, and `DishImage.createdAt` per `data-model.md` in `backend/src/main/java/com/comedor/shared/storage/DishImage.java`
- [ ] T018 Create `DishImageRepository` extending `JpaRepository<DishImage, UUID>` in `backend/src/main/java/com/comedor/shared/storage/DishImageRepository.java`
- [ ] T019 Write failing unit tests in `DishImageValidatorTest` verifying magic-byte detection (`JPG`, `PNG`, `WebP`), exact `5 MB` limit enforcement (`DishImage.sizeBytes`), empty file rejection, and spoofed MIME/unsupported format rejection (`SVG`, `GIF`, `PDF`) in `backend/src/test/java/com/comedor/shared/storage/DishImageValidatorTest.java`
- [ ] T020 Implement `DishImageValidator` validating non-empty payload, `<= 5 MB` (`DishImage.sizeBytes`), and `JPG`/`PNG`/`WebP` magic bytes (`DishImage.contentType`) per `data-model.md` and `research.md` in `backend/src/main/java/com/comedor/shared/storage/DishImageValidator.java`
- [ ] T021 Write failing unit tests in `PostgresImageStorageServiceTest` covering `store` (generating opaque UUID and persisting `DishImage`), `findById` (present and absent), and `delete` in `backend/src/test/java/com/comedor/shared/storage/PostgresImageStorageServiceTest.java`
- [ ] T022 Implement `PostgresImageStorageService` implementing `ImageStorageService` backed by `DishImageRepository` in `backend/src/main/java/com/comedor/shared/storage/PostgresImageStorageService.java`
- [ ] T023 Update `SecurityConfig` to permit public `GET /api/v1/media/dishes/**` while keeping `/api/v1/kitchen/**` restricted to `ROLE_CHEF` per `contracts/menu-api.md` in `backend/src/main/java/com/comedor/shared/security/SecurityConfig.java`
- [ ] T024 Update `GlobalExceptionHandler` to map `MaxUploadSizeExceededException` (`400 FILE_TOO_LARGE` in Spanish) and `uq_dishes_establishment_lower_name` (`409 DISH_NAME_ALREADY_EXISTS` in Spanish) per `research.md` and `contracts/menu-api.md` in `backend/src/main/java/com/comedor/shared/exception/GlobalExceptionHandler.java`
- [ ] T025 Write failing MockMvc tests in `MediaControllerTest` verifying `GET /api/v1/media/dishes/{imageId}` returns `200 OK` without auth with `Content-Type`, `X-Content-Type-Options: nosniff`, `Cache-Control: public, max-age=31536000, immutable`, and `404 Not Found` for unknown IDs in `backend/src/test/java/com/comedor/shared/storage/MediaControllerTest.java`
- [ ] T026 Implement `MediaController` exposing `GET /api/v1/media/dishes/{imageId}` via `ImageStorageService` per `contracts/menu-api.md` in `backend/src/main/java/com/comedor/shared/storage/MediaController.java`

### Frontend Shared API Support & Impeccable Pre-Edit Gate

- [ ] T027 Write failing Vitest tests in `apiClient.test.ts` verifying `apiClient.put` sends `FormData` bodies without `JSON.stringify` or manual `Content-Type` header and `resolveMediaUrl` resolves relative media paths against `VITE_API_BASE_URL` in `frontend/src/api/apiClient.test.ts`
- [ ] T028 Update `apiClient.ts` to support `FormData` in `put()` and export `resolveMediaUrl()` per `research.md` in `frontend/src/api/apiClient.ts`
- [ ] T029 [P] Create `dishApi.ts` with TypeScript contracts (`DishStatus`, `KitchenDishSummary`, `KitchenDishDetail`, `KitchenDishIngredient`, request types) and API client functions (`listKitchenDishes`, `getKitchenDish`, `createKitchenDish`, `updateKitchenDish`, `uploadKitchenDishPhoto`, `replaceKitchenDishIngredients`, `submitKitchenDishForReview`, `deleteKitchenDish`) per `contracts/menu-api.md` in `frontend/src/services/dishApi.ts`
- [ ] T030 Verify `.agent/skills/impeccable/reference/craft-floor.md` checklist and run `backend` + `frontend` baseline compilation/tests before starting User Stories in `specs/005-kitchen-dish-recipes/plan.md`

**Milestone Checkpoint 1**: Pause, verify Flyway/JPA compilation, storage/media tests, and frontend API tests, present consolidated Spanish report, and await confirmation before Phase 2 (`US1`).

---

## Phase 2: User Story 1 - Create and Manage Dish Base Profiles in Draft (`Chef 2.2.1`) (Priority: P1) 🎯 MVP

**Goal**: Enable `CHEF` users to open the `"Recetas"` tab in `/kitchen`, list/search/filter establishment dish profiles (`Todos`, `Borrador`, `Pendiente de revisión`), create and edit Step 1 base profiles in `Borrador` (`name` unique case-insensitively per establishment, `description`, optional `JPG`/`PNG`/`WebP` photo up to `5 MB` with replacement cleanup), and delete `Borrador` drafts with strict `ROLE_CHEF` and `establishment_id` isolation.

**Independent Test**: Log in as `CHEF`, open `"Recetas"`, create a draft without a photo and another with a valid photo, verify search and status filtering (`Todos`/`Borrador`/`Pendiente de revisión`), edit base fields and replace the photo, delete a draft, and confirm duplicate names, invalid files, non-`CHEF` roles, and cross-establishment access are rejected.

### Backend Tests & Implementation (Red -> Green)

- [ ] T031 [US1] Write failing unit tests in `KitchenDishServiceTest` covering `listDishes` (status/search filters, establishment isolation, zero costs), `getDishDetail` (own vs cross-establishment `404`), `createDish` (trimmed `Dish.name`/`Dish.description`, case-insensitive duplicate `409`), `updateDish` (`DRAFT` allowed, `PENDING_REVIEW` `409`), `uploadDishPhoto` (validates via `DishImageValidator`, stores new UUID via `ImageStorageService`, deletes old photo, blocks `PENDING_REVIEW`), and `deleteDish` (`DRAFT` deletes dish + image, `PENDING_REVIEW` `409`) in `backend/src/test/java/com/comedor/menu/service/KitchenDishServiceTest.java`
- [ ] T032 [US1] Implement `KitchenDishService` methods for `listDishes`, `getDishDetail`, `createDish`, `updateDish`, `uploadDishPhoto`, and `deleteDish` enforcing `data-model.md` constraints (`Dish.name`, `Dish.description`, `Dish.photoImageId`, `Dish.status`) and `establishment_id` isolation in `backend/src/main/java/com/comedor/menu/service/KitchenDishService.java`
- [ ] T033 [US1] Write failing MockMvc contract and RBAC tests in `KitchenDishControllerTest` covering `GET /api/v1/kitchen/dishes`, `GET /api/v1/kitchen/dishes/{id}`, `POST /api/v1/kitchen/dishes`, `PUT /api/v1/kitchen/dishes/{id}`, `PUT /api/v1/kitchen/dishes/{id}/photo`, `DELETE /api/v1/kitchen/dishes/{id}`, `400`/`404`/`409` Spanish errors, zero cost fields in JSON, and `403 Forbidden` for `ADMIN`/`COUNTER_MANAGER`/`DINER` in `backend/src/test/java/com/comedor/menu/controller/KitchenDishControllerTest.java`
- [ ] T034 [US1] Implement `KitchenDishController` endpoints (`GET` list/detail, `POST`, `PUT`, `PUT .../photo`, `DELETE`) extracting `establishmentId` exclusively from `AuthenticatedUser` per `contracts/menu-api.md` in `backend/src/main/java/com/comedor/menu/controller/KitchenDishController.java`

### Frontend Tests & Implementation (Red -> Green)

- [ ] T035 [P] [US1] Write failing Vitest + RTL tests in `DishRecipeWizard.test.tsx` covering Step 1 create/edit form (`name`, `description`), optional photo upload preview and file type/size validation feedback in Spanish, saving draft without photo, updating existing draft + replacing photo, and `"Volver a recetas"` navigation in `frontend/src/kitchen/DishRecipeWizard.test.tsx`
- [ ] T036 [US1] Implement `DishRecipeWizard.tsx` with integrated 3-step stepper shell (`1. Ficha base` -> `2. Ingredientes` -> `3. Revisión y envío`) and complete Step 1 base profile + photo upload flow using `impeccable` ("Porcelana & Azul Real", `8px/6px` radius, `@phosphor-icons/react`, zero emojis) in `frontend/src/kitchen/DishRecipeWizard.tsx`
- [ ] T037 [US1] Write failing Vitest + RTL tests in `KitchenRecipesSection.test.tsx` covering loading/empty/error states, name search, status filter pills (`Todos`, `Borrador`, `Pendiente de revisión`), opening `"Nueva receta"` and existing `Borrador` in `DishRecipeWizard`, deleting a `Borrador` with confirmation, and hiding delete controls on `Pendiente de revisión` dishes in `frontend/src/kitchen/KitchenRecipesSection.test.tsx`
- [ ] T038 [US1] Implement `KitchenRecipesSection.tsx` with `staleTime: 0`, search + status filter pills, recipe list cards/rows (photo thumbnail, status badge, ingredient count, discontinued warning), draft deletion confirmation, and integrated view toggle to `DishRecipeWizard` in `frontend/src/kitchen/KitchenRecipesSection.tsx`
- [ ] T039 [US1] Write failing Vitest + RTL tests in `KitchenWorkspacePage.test.tsx` verifying the `"Recetas"` tab is enabled alongside `"Ingredientes"`, switches cleanly between both sections, and keeps `"Pedidos"` marked as upcoming `"Sprint 4"` in `frontend/src/kitchen/KitchenWorkspacePage.test.tsx`
- [ ] T040 [US1] Update `KitchenWorkspacePage.tsx` to enable the `"Recetas"` tab rendering `KitchenRecipesSection` alongside `"Ingredientes"` in `frontend/src/kitchen/KitchenWorkspacePage.tsx`

**Milestone Checkpoint 2**: Pause, run backend + frontend test suites, present consolidated Spanish report for `US1`, and await confirmation before Phase 3 (`US2`).

---

## Phase 3: User Story 2 - Assign Recipe Ingredients and Quantities per Serving (`Chef 2.2.2`) (Priority: P1)

**Goal**: Enable `CHEF` users in Step 2 of `DishRecipeWizard` to assign, update, and remove active ingredients from their establishment's inventory with positive decimal quantities per serving (`> 0`, up to 3 decimal places) in each ingredient's base inventory unit (`g`, `kg`, `ml`, `l`, `unidad`), preventing duplicate ingredients, displaying `"Sin stock"` indicators on zero-stock active ingredients, and exposing zero cost/batch information.

**Independent Test**: Open a `Borrador` dish at Step 2, add active ingredients (including one with `0` stock showing `"Sin stock"`) with decimal quantities in their base units, verify discontinued ingredients are excluded and duplicate/non-positive quantities are rejected in Spanish, save Step 2, and confirm persisted quantities and zero exposed costs.

### Backend Tests & Implementation (Red -> Green)

- [ ] T041 [US2] Write failing unit tests in `KitchenDishServiceTest` covering `replaceDishIngredients` (atomic replacement of `DishIngredient` lines, active establishment ingredients including `0` stock with `outOfStock: true`, `DishIngredient.quantity > 0` up to 3 decimals, rejecting duplicate `DishIngredient.ingredientId`, rejecting `DISCONTINUED` or cross-establishment ingredients, rejecting `PENDING_REVIEW` dishes, and allowing empty list clear in `DRAFT`) in `backend/src/test/java/com/comedor/menu/service/KitchenDishServiceTest.java`
- [ ] T042 [US2] Implement `@Transactional` `replaceDishIngredients` in `KitchenDishService.java` enforcing `data-model.md` constraints (`DishIngredient.dishId`, `DishIngredient.ingredientId`, `DishIngredient.quantity`) and live stock availability lookup without cost/batch exposure in `backend/src/main/java/com/comedor/menu/service/KitchenDishService.java`
- [ ] T043 [US2] Write failing MockMvc tests in `KitchenDishControllerTest` for `PUT /api/v1/kitchen/dishes/{id}/ingredients` covering `200 OK` with `outOfStock` flags and zero cost fields, `400` (`VALIDATION_ERROR`, `DUPLICATE_RECIPE_INGREDIENT`, `INGREDIENT_DISCONTINUED`), `404` (`DISH_NOT_FOUND`, `INGREDIENT_NOT_FOUND`), `409` (`DISH_NOT_EDITABLE`), and `403` for non-`CHEF` roles in `backend/src/test/java/com/comedor/menu/controller/KitchenDishControllerTest.java`
- [ ] T044 [US2] Implement `PUT /api/v1/kitchen/dishes/{id}/ingredients` in `KitchenDishController.java` per `contracts/menu-api.md` in `backend/src/main/java/com/comedor/menu/controller/KitchenDishController.java`

### Frontend Tests & Implementation (Red -> Green)

- [ ] T045 [US2] Write failing Vitest + RTL tests in `DishRecipeWizard.test.tsx` covering Step 2 active ingredient selector (`staleTime: 0`), displaying base inventory unit and `"Sin stock"` badge on zero-stock active ingredients, preventing duplicate selection, validating `quantity > 0` with max 3 decimals in Spanish, editing/removing ingredient rows, saving Step 2, and verifying zero cost/price labels render in `frontend/src/kitchen/DishRecipeWizard.test.tsx`
- [ ] T046 [US2] Implement Step 2 (`Ingredientes`) in `DishRecipeWizard.tsx` with active ingredient selector, base-unit quantity inputs (`IBM Plex Mono` `tabular-nums`), `"Sin stock"` indicators, duplicate-prevention guard, discontinued-ingredient highlight if already attached, and atomic save to `replaceKitchenDishIngredients` in `frontend/src/kitchen/DishRecipeWizard.tsx`

**Milestone Checkpoint 3**: Pause, run backend + frontend test suites, present consolidated Spanish report for `US2`, and await confirmation before Phase 4 (`US3`).

---

## Phase 4: User Story 3 - Submit Complete Dish Profile for Administrator Review (`Chef 2.2.4`) (Priority: P1)

**Goal**: Enable `CHEF` users in Step 3 of `DishRecipeWizard` to review the complete dish summary and submit valid drafts (`DRAFT -> PENDING_REVIEW`), blocking incomplete drafts or drafts containing ingredients discontinued mid-draft with explicit Spanish guidance and quick-fix navigation, and locking submitted dishes into read-only inspection (`DishReadOnlyDetail`).

**Independent Test**: Attempt submitting drafts missing a photo, missing ingredients, or containing an ingredient discontinued by an admin -> verify `422` Spanish error list and jump-back links; complete all requirements and click `"Enviar a revisión"` -> verify status transitions to `Pendiente de revisión`, re-opening renders `DishReadOnlyDetail` with zero mutation controls, and direct edits/deletes return `409 Conflict`.

### Backend Tests & Implementation (Red -> Green)

- [ ] T047 [US3] Write failing unit tests in `KitchenDishServiceTest` covering `submitDishForReview` (valid `DRAFT -> PENDING_REVIEW` transition, `422 DISH_INCOMPLETE_FOR_REVIEW` aggregating all unmet conditions: missing `Dish.photoImageId`, empty ingredients, and `DISCONTINUED` ingredients listed by name, `409 DISH_NOT_EDITABLE` on already-submitted dishes, and cross-establishment `404`) in `backend/src/test/java/com/comedor/menu/service/KitchenDishServiceTest.java`
- [ ] T048 [US3] Implement `@Transactional` `submitDishForReview` in `KitchenDishService.java` validating all `FR-012`/`FR-013` preconditions together and transitioning `Dish.status` from `DRAFT` to `PENDING_REVIEW` per `data-model.md` in `backend/src/main/java/com/comedor/menu/service/KitchenDishService.java`
- [ ] T049 [US3] Write failing MockMvc tests in `KitchenDishControllerTest` for `POST /api/v1/kitchen/dishes/{id}/submit` covering `200 OK` (`PENDING_REVIEW`), `422` structured Spanish `fieldErrors` (`photo`, `ingredients`, `discontinuedIngredients`), `409` on repeat submit, `404` cross-establishment, and `403` for non-`CHEF` roles in `backend/src/test/java/com/comedor/menu/controller/KitchenDishControllerTest.java`
- [ ] T050 [US3] Implement `POST /api/v1/kitchen/dishes/{id}/submit` in `KitchenDishController.java` per `contracts/menu-api.md` in `backend/src/main/java/com/comedor/menu/controller/KitchenDishController.java`

### Frontend Tests & Implementation (Red -> Green)

- [ ] T051 [P] [US3] Write failing Vitest + RTL tests in `DishReadOnlyDetail.test.tsx` verifying full read-only display of a `Pendiente de revisión` dish (photo, name, description, status badge, ingredient list with quantities/base units/`"Sin stock"` indicator, clean read-only `"Discontinuado"` badge if an ingredient was discontinued after submission, and `"Volver a recetas"` button) and confirming zero edit, withdraw, delete, or cost/price elements render in `frontend/src/kitchen/DishReadOnlyDetail.test.tsx`
- [ ] T052 [US3] Implement `DishReadOnlyDetail.tsx` rendering complete read-only dish inspection for `PENDING_REVIEW` dishes (including `"Sin stock"` and read-only `"Discontinuado"` ingredient badges without mutation controls) using `impeccable` ("Porcelana & Azul Real") in `frontend/src/kitchen/DishReadOnlyDetail.tsx`
- [ ] T053 [US3] Write failing Vitest + RTL tests in `DishRecipeWizard.test.tsx` covering Step 3 review summary, client/server validation checklist displaying missing photo, missing ingredients, or discontinued ingredients with quick-fix links to Step 1 / Step 2, and successful `"Enviar a revisión"` transitioning to `Pendiente de revisión` in `frontend/src/kitchen/DishRecipeWizard.test.tsx`
- [ ] T054 [US3] Implement Step 3 (`Revisión y envío`) in `DishRecipeWizard.tsx` calling `submitKitchenDishForReview`, rendering structured Spanish `fieldErrors` with Step 1/Step 2 jump links, and updating TanStack Query caches on success in `frontend/src/kitchen/DishRecipeWizard.tsx`
- [ ] T055 [US3] Write failing Vitest + RTL tests in `KitchenRecipesSection.test.tsx` verifying clicking a `Pendiente de revisión` dish opens `DishReadOnlyDetail` while clicking a `Borrador` dish opens `DishRecipeWizard` in `frontend/src/kitchen/KitchenRecipesSection.test.tsx`
- [ ] T056 [US3] Update `KitchenRecipesSection.tsx` to route `PENDING_REVIEW` dish selection to `DishReadOnlyDetail` and `DRAFT` selection to `DishRecipeWizard` in `frontend/src/kitchen/KitchenRecipesSection.tsx`

**Milestone Checkpoint 4**: Pause, run backend + frontend test suites, present consolidated Spanish report for `US3`, and await confirmation before Phase 5 (Polish).

---

## Phase 5: Polish & Cross-Cutting Verification

**Purpose**: Close `/kitchen` UI quality under `impeccable` (`critique`, `audit`, `polish`), verify zero emojis / 100% Spanish / single-line comment rules, and run complete automated backend/frontend test suites and build checks against `quickstart.md`.

- [ ] T057 Run `impeccable` closeout (`critique`, `audit`, `polish`) on `/kitchen` (`KitchenWorkspacePage`, `KitchenRecipesSection`, `DishRecipeWizard`, `DishReadOnlyDetail`) verifying `DESIGN.md` ("Porcelana & Azul Real"), operational `8px/6px` border radius, WCAG AA contrast, responsive mobile/desktop layout, keyboard navigation, zero emojis, and 100% Spanish copy in `frontend/src/kitchen/KitchenRecipesSection.tsx`
- [ ] T058 [P] Audit all new/modified backend and frontend source files for Constitution code conventions (single-line `//`/`--` comments only, 4-space Java / 2-space TS indentation, zero `@Entity` exposure in controllers, zero `DevSeedInitializer` edits, zero cost/price leaks in kitchen DTOs/UI) in `specs/005-kitchen-dish-recipes/plan.md`
- [ ] T059 Execute full backend test suite (`./backend/mvnw -B -f backend/pom.xml test -Daether.syncContext.named.factory=noop`), frontend test suite (`npm --prefix frontend test -- --run`), and production build (`npm --prefix frontend run build`) verifying `quickstart.md` gates in `specs/005-kitchen-dish-recipes/quickstart.md`

**Milestone Checkpoint 5**: Pause, present final consolidated Spanish delivery report summarizing all 5 phases, test results, commits, and readiness to merge `spec-005-kitchen-dish-recipes` back into `sprint-2`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Foundational)**: Starts immediately; BLOCKS Phases 2, 3, and 4.
- **Phase 2 (`US1` — Base Profile & Photo)**: Depends on Phase 1 completion. Delivers MVP base drafting, photo upload, search/filter list, and draft deletion.
- **Phase 3 (`US2` — Recipe Ingredients)**: Depends on Phase 2 (`US1`) because Step 2 attaches ingredients to a `Borrador` dish inside `DishRecipeWizard`.
- **Phase 4 (`US3` — Submit & Read-Only Lock)**: Depends on Phase 2 (`US1`) and Phase 3 (`US2`) because Step 3 validates both Step 1 base/photo fields and Step 2 active ingredients before transitioning to `PENDING_REVIEW`.
- **Phase 5 (Polish & Verification)**: Depends on Phases 1–4 completion.

### Parallel Opportunities

- **Phase 1**: After `T001`, truly independent files (`T002`, `T003`, `T005`, `T008`, `T009`, `T010`, `T012`, `T013`, `T015`, `T017`, `T029`) are marked `[P]`, while compile-dependent tasks (`T004`, `T006`, `T007`, `T011`, `T014`, `T016`) and TDD pairs (`T019 -> T020`, `T021 -> T022`, `T025 -> T026`, `T027 -> T028`) execute sequentially.
- **Phase 2 (`US1`)**: `T035` (`DishRecipeWizard.test.tsx`) can be authored in parallel with backend `US1` tasks once Phase 1 completes.
- **Phase 4 (`US3`)**: `T051` (`DishReadOnlyDetail.test.tsx`) can be authored in parallel with backend `US3` tasks.
- **Phase 5**: `T058` (code convention audit) can run in parallel with `T057` (`impeccable` polish) prior to final verification `T059`.

### Parallel Example: Phase 1 Foundational Models & DTOs

```text
# Truly independent files after T001 (each producing its own 1:1 atomic commit):
T002 [P] application.yml multipart limits
T003 [P] DishStatus.java
T005 [P] DishIngredient.java
T008 [P] CreateDishRequest.java
T009 [P] UpdateDishRequest.java
T010 [P] RecipeIngredientInput.java
T012 [P] KitchenDishIngredientDto.java
T013 [P] KitchenDishSummaryDto.java
T015 [P] StoredImage.java
T017 [P] DishImage.java
```

## Implementation Strategy

1. **Foundation First (Phase 1)**: Land Flyway `V5`, `menu` domain types, decoupled `ImageStorageService` + `MediaController`, and `apiClient` `FormData` support with green baseline tests.
2. **MVP Increment (Phase 2 — `US1`)**: Deliver working `"Recetas"` tab, Step 1 draft creation/editing, photo upload/replacement, search/status filtering, and draft deletion.
3. **Recipe Authoring (Phase 3 — `US2`)**: Add Step 2 active ingredient assignment with base units, `"Sin stock"` indicators, and duplicate/precision guards.
4. **Handoff & Read-Only Lock (Phase 4 — `US3`)**: Add Step 3 pre-submission validation, `DRAFT -> PENDING_REVIEW` transition, and `DishReadOnlyDetail`.
5. **Closeout (Phase 5)**: Complete `impeccable` `critique`/`audit`/`polish` and full automated test + build verification before merging into `sprint-2`.
