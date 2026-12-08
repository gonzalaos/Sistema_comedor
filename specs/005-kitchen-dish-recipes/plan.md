# Implementation Plan: Dish Profiles and Recipe Creation in Kitchen

**Branch**: `spec-005-kitchen-dish-recipes` (created from `sprint-2`) | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/005-kitchen-dish-recipes/spec.md`

## Summary

Implement Sprint 2 Module 2 (`Chef 2.2.1`, `Chef 2.2.2`, `Chef 2.2.4`) providing establishment-isolated dish profile drafting, decoupled photo storage (`ImageStorageService` + `PostgresImageStorageService` on `dish_images` + public immutable `/api/v1/media/dishes/{imageId}`), atomic recipe ingredient assignment in base inventory units (`dishes` + `dish_ingredients`), and validated submission to administrator review (`DRAFT -> PENDING_REVIEW` read-only lock). On the frontend, enable the `"Recetas"` tab in `/kitchen` (`staleTime: 0`, `React.lazy`) with an integrated recipe list, guided 3-step wizard (`1. Ficha base` -> `2. Ingredientes` -> `3. Revisión y envío`), and read-only detail view designed under `impeccable` ("Porcelana & Azul Real").

## Technical Context

**Language/Version**: Java 21 LTS (backend), TypeScript 5.x + React 19 (frontend)
**Primary Dependencies**: Spring Boot 3.4, Spring Security (stateless JWT), Spring Data JPA, Flyway; Vite 6, Tailwind CSS v4, TanStack Query, React Router v7, `@phosphor-icons/react`
**Storage**: PostgreSQL 16 (Flyway migration `V5__kitchen_dish_recipes.sql`: `dish_images`, `dishes`, `dish_ingredients`) behind `ImageStorageService` port
**Testing**: JUnit 5 + Mockito + Spring Boot Test / MockMvc (backend); Vitest + React Testing Library (frontend)
**Target Platform**: Linux web service (`backend/`, Render free tier compatible) + browser SPA (`frontend/`)
**Project Type**: Modular monolith web application (`backend/` + `frontend/`)
**Performance Goals**: Recipe list loads and filters in `< 2s` (`staleTime: 0`); `GET /api/v1/kitchen/dishes` never loads `BYTEA` image payloads; served dish photos use `Cache-Control: public, max-age=31536000, immutable`; `/kitchen` remains code-split via `React.lazy`
**Constraints**: Strict `CHEF`-only RBAC on `/api/v1/kitchen/dishes/**`, strict `establishment_id` tenant isolation from JWT, magic-byte image validation (`JPG`/`PNG`/`WebP`, `<= 5 MB`), zero cost/batch/price exposure in kitchen views or DTOs, zero emojis, 100% Spanish UI copy and validation errors, single-line comments only (`//` and `--`), `impeccable` craft-floor/audit compliance
**Scale/Scope**: Sprint 2 Module 2 (3 user stories: `Chef 2.2.1`, `Chef 2.2.2`, `Chef 2.2.4`), 1 Flyway migration (`V5`), 1 shared storage abstraction (`com.comedor.shared.storage`), 1 new backend domain module (`com.comedor.menu`), 1 frontend API service (`dishApi.ts`), and 1 expanded frontend operational surface (`/kitchen` -> `"Recetas"` tab)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle / Rule | Status | How This Plan Complies |
|---|---|---|
| **I. Modular Layered Monorepo & Decoupled Integrations** | PASS | New backend module `com.comedor.menu.{controller,service,repository,dto,model}` (DTO-only controllers, never `@Entity`). Image storage decoupled behind `com.comedor.shared.storage.ImageStorageService` with `PostgresImageStorageService` adapter (mockable in tests, swappable for S3/Cloudinary later). |
| **II. Strict Test-First (TDD)** | PASS | Every backend/frontend unit has automated tests written first (Red -> Green -> Refactor) using JUnit 5/Mockito/MockMvc and Vitest/RTL. |
| **III. Strict RBAC & Multi-Establishment Isolation** | PASS | `establishment_id` extracted exclusively from JWT `AuthenticatedUser`. `/api/v1/kitchen/dishes/**` requires `ROLE_CHEF`; non-`CHEF` receives `403`, cross-establishment IDs receive `404`. Public `/api/v1/media/dishes/{imageId}` serves opaque UUID binary images only. |
| **IV. Transactional Integrity & State Machine** | PASS | Photo replacement (store new + delete old), recipe ingredient replacement, draft deletion, and `DRAFT -> PENDING_REVIEW` submission run in `@Transactional` boundaries. `DishStatus` cleanly anticipates `PUBLISHED` and `NEEDS_CORRECTION`. |
| **V. Real-Time Sync & Fault Resilience** | PASS | Kitchen recipes and ingredients use `staleTime: 0` so admin stock changes (`"Sin stock"`) and discontinued ingredients reflect immediately on fetch/navigation. |
| **VI. Frontend Design Governance (`impeccable`)** | PASS | Follows `DESIGN.md` ("Porcelana & Azul Real"), operational `8px/6px` radius of `/kitchen`, `DM Sans` + `IBM Plex Mono` (`tabular-nums`), `@phosphor-icons/react`, zero emojis, `min-h-[100dvh]`, shared `frontend/src/components/ui/`, and `craft-floor`/`critique`/`audit`/`polish` closeout. |
| **VII. Autonomous Vertical Slice & Milestone TDD** | PASS | Implementation tasks will be structured in vertical slices (`US1` -> `US2` -> `US3`) with atomic 1:1 commits and milestone reporting in Spanish. |
| **Rules & Conventions (Stack, Comments, `.agents/rules/frontend.md`)** | PASS | Flyway `V5__...` migration (no `ddl-auto`), single-line `//`/`--` comments, 4-space Java / 2-space TS, `React.lazy` preserved on `/kitchen`, `FormData` support in `apiClient.ts`. |

*Post-Phase 1 Re-Check*: All Phase 1 artifacts (`research.md`, `data-model.md`, `contracts/menu-api.md`, `quickstart.md`) satisfy Principles I–VII with zero violations or exceptions.

## Project Structure

### Documentation (this feature)

```text
specs/005-kitchen-dish-recipes/
├── spec.md
├── checklists/
│   └── requirements.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/
    └── menu-api.md
```

### Source Code (repository root)

```text
backend/
├── src/main/resources/
│   ├── application.yml                                # Multipart max-file-size / max-request-size limits
│   └── db/migration/
│       └── V5__kitchen_dish_recipes.sql               # dish_images, dishes, dish_ingredients tables & indexes
├── src/main/java/com/comedor/
│   ├── shared/
│   │   ├── exception/
│   │   │   └── GlobalExceptionHandler.java            # Add MaxUploadSizeExceededException + dish unique constraint mapping
│   │   ├── security/
│   │   │   └── SecurityConfig.java                    # Permit GET /api/v1/media/dishes/**
│   │   └── storage/
│   │       ├── ImageStorageService.java               # Decoupled image storage port interface
│   │       ├── StoredImage.java                       # Immutable record (id, contentType, sizeBytes, data)
│   │       ├── DishImage.java                         # JPA entity for dish_images table
│   │       ├── DishImageRepository.java               # Spring Data repository for dish_images
│   │       ├── PostgresImageStorageService.java       # Default PostgreSQL BYTEA adapter
│   │       ├── DishImageValidator.java                # Magic-byte (JPG/PNG/WebP) + 5 MB validation
│   │       └── MediaController.java                   # GET /api/v1/media/dishes/{imageId}
│   └── menu/
│       ├── controller/
│       │   └── KitchenDishController.java             # /api/v1/kitchen/dishes/** endpoints (ROLE_CHEF)
│       ├── dto/
│       │   ├── CreateDishRequest.java
│       │   ├── UpdateDishRequest.java
│       │   ├── ReplaceDishIngredientsRequest.java
│       │   ├── RecipeIngredientInput.java
│       │   ├── KitchenDishSummaryDto.java
│       │   ├── KitchenDishDetailDto.java
│       │   └── KitchenDishIngredientDto.java
│       ├── model/
│       │   ├── Dish.java
│       │   ├── DishIngredient.java
│       │   └── DishStatus.java
│       ├── repository/
│       │   ├── DishRepository.java
│       │   └── DishIngredientRepository.java
│       └── service/
│           └── KitchenDishService.java
└── src/test/java/com/comedor/
    ├── shared/storage/
    │   ├── DishImageValidatorTest.java
    │   ├── PostgresImageStorageServiceTest.java
    │   └── MediaControllerTest.java
    └── menu/
        ├── service/KitchenDishServiceTest.java
        └── controller/KitchenDishControllerTest.java

frontend/
├── src/
│   ├── api/
│   │   ├── apiClient.ts                               # FormData support on put() + resolveMediaUrl() helper
│   │   └── apiClient.test.ts
│   ├── services/
│   │   └── dishApi.ts                                 # Kitchen dish API client & TypeScript contracts
│   └── kitchen/
│       ├── KitchenWorkspacePage.tsx                   # Enable "Recetas" tab alongside "Ingredientes"
│       ├── KitchenWorkspacePage.test.tsx
│       ├── KitchenRecipesSection.tsx                  # Recipe list (search, status pills) + view switcher
│       ├── KitchenRecipesSection.test.tsx
│       ├── DishRecipeWizard.tsx                       # Integrated 3-step wizard (Base -> Ingredients -> Review/Submit)
│       ├── DishRecipeWizard.test.tsx
│       ├── DishReadOnlyDetail.tsx                     # Read-only detail view for PENDING_REVIEW dishes
│       └── DishReadOnlyDetail.test.tsx
```

**Structure Decision**: Extends the modular monolith structure (`com.comedor.shared.storage` + `com.comedor.menu` on backend; `frontend/src/services/` + `frontend/src/kitchen/` on frontend), reusing `InventoryService`/repositories from Module 1, `SecurityConfig` role boundaries, `GlobalExceptionHandler`, and `frontend/src/components/ui/` primitives.

## Complexity Tracking

No constitution violations or exceptions required.
