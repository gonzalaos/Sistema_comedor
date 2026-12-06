# Implementation Plan: Ingredient Inventory and Initial Stock (FIFO)

**Branch**: `spec-004-ingredient-inventory-fifo` (created from `sprint-2`) | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/004-ingredient-inventory-fifo/spec.md`

## Summary

Implement Sprint 2 Module 1 (`Admin 4.1.1`, `Admin 4.1.2`, `Chef 2.1.1`) providing establishment-isolated ingredient inventory management with chronological FIFO batch tracking (`ingredients` + `ingredient_batches`), atomic downward FIFO deductions and upward batch creation, domain stock-change events for future dish availability (`IngredientStockChangedEvent`), an Inventory management workspace in `/admin` (`staleTime: 30_000`), and a lazy-loaded read-only ingredient catalog in `/kitchen` (`staleTime: 0`) designed with `impeccable` ("Porcelana & Azul Real").

## Technical Context

**Language/Version**: Java 21 LTS (backend), TypeScript 5.x + React 19 (frontend)
**Primary Dependencies**: Spring Boot 3.4, Spring Security (stateless JWT), Spring Data JPA, Flyway; Vite 6, Tailwind CSS v4, TanStack Query, React Router v7, `@phosphor-icons/react`
**Storage**: PostgreSQL 16 (Flyway migration `V4__ingredient_inventory_fifo.sql`)
**Testing**: JUnit 5 + Mockito + Spring Boot Test / MockMvc (backend); Vitest + React Testing Library (frontend)
**Target Platform**: Linux web service (`backend/`) + browser SPA (`frontend/`)
**Project Type**: Modular monolith web application (`backend/` + `frontend/`)
**Performance Goals**: Kitchen catalog loads and filters in `< 2s` (`staleTime: 0`); Admin inventory tab switches feel instant (`staleTime: 30_000` with immediate `setQueryData` / `invalidateQueries` cache updates); `/kitchen` split via `React.lazy`
**Constraints**: Strict `establishment_id` tenant isolation, RBAC (`ADMIN` read/write vs `CHEF` read-only active catalog), pessimistic row locking (`FOR UPDATE`) on FIFO stock mutations, zero emojis, 100% Spanish UI copy and validation errors, single-line comments only (`//` and `--`), `impeccable` craft-floor/audit compliance
**Scale/Scope**: Sprint 2 Module 1 (3 user stories: `Admin 4.1.1`, `Admin 4.1.2`, `Chef 2.1.1`), 1 Flyway migration, 1 backend feature module (`inventory`), 2 frontend feature surfaces (`/admin` Inventory + `/kitchen` Workspace)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle / Rule | Status | How This Plan Complies |
|---|---|---|
| **I. Modular Layered Monorepo** | PASS | New backend module `com.comedor.inventory.{controller,service,repository,dto,model}`; controllers expose DTOs only, never `@Entity`. Domain event decouples future `menu` module. |
| **II. Strict Test-First (TDD)** | PASS | Every backend/frontend unit has tests written first (Red -> Green -> Refactor) using JUnit 5/Mockito/MockMvc and Vitest/RTL. |
| **III. Strict RBAC & Multi-Establishment Isolation** | PASS | `establishment_id` extracted exclusively from JWT `AuthenticatedUser`. `/api/v1/admin/ingredients/**` requires `ROLE_ADMIN`; `/api/v1/kitchen/ingredients` requires `ROLE_CHEF`. |
| **IV. Transactional Integrity & Stock Atomicity** | PASS | FIFO restocks and manual adjustments execute in `@Transactional` with `PESSIMISTIC_WRITE` row lock on `Ingredient`; `DISCONTINUED` preserves batches via soft status flag. |
| **V. Real-Time Sync & Fault Resilience** | PASS | `IngredientStockChangedEvent` prepares async/event-driven dish re-evaluation; `/kitchen` uses `staleTime: 0` for fresh reads. |
| **VI. Frontend Design Governance (`impeccable`)** | PASS | Follows `DESIGN.md` ("Porcelana & Azul Real"), `DM Sans` + `IBM Plex Mono` (`tabular-nums`), `@phosphor-icons/react`, zero emojis, `min-h-[100dvh]`, `frontend/src/components/ui/`, and `craft-floor`/`critique`/`audit`/`polish` gates. |
| **VII. Autonomous Vertical Slice & Milestone TDD** | PASS | Tasks ordered in vertical slices with atomic 1:1 commits and milestone reporting in Spanish. |
| **Rules & Conventions (Stack, Comments, `.agents/rules/frontend.md`)** | PASS | Flyway `V4__...` migration (no `ddl-auto`), single-line `//`/`--` comments, 4-space Java / 2-space TS, `React.lazy` for `/kitchen`, scoped `staleTime`. |

*Post-Phase 1 Re-Check*: All Phase 1 artifacts (`data-model.md`, `contracts/inventory-api.md`, `quickstart.md`) preserve every gate above with zero violations.

## Project Structure

### Documentation (this feature)

```text
specs/004-ingredient-inventory-fifo/
├── spec.md
├── checklists/
│   └── requirements.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/
    └── inventory-api.md
```

### Source Code (repository root)

```text
backend/
├── src/main/resources/db/migration/
│   └── V4__ingredient_inventory_fifo.sql
├── src/main/java/com/comedor/inventory/
│   ├── controller/
│   │   ├── AdminInventoryController.java
│   │   └── KitchenInventoryController.java
│   ├── dto/
│   │   ├── AdminIngredientDto.java
│   │   ├── CreateIngredientRequest.java
│   │   ├── UpdateIngredientRequest.java
│   │   ├── AddIngredientBatchRequest.java
│   │   ├── AdjustIngredientStockRequest.java
│   │   ├── IngredientBatchDto.java
│   │   └── KitchenIngredientDto.java
│   ├── model/
│   │   ├── Ingredient.java
│   │   ├── IngredientBatch.java
│   │   ├── IngredientStatus.java
│   │   ├── IngredientUnit.java
│   │   └── IngredientStockChangedEvent.java
│   ├── repository/
│   │   ├── IngredientRepository.java
│   │   └── IngredientBatchRepository.java
│   └── service/
│       └── InventoryService.java
└── src/test/java/com/comedor/inventory/
    ├── service/InventoryServiceTest.java
    └── controller/
        ├── AdminInventoryControllerTest.java
        └── KitchenInventoryControllerTest.java

frontend/
├── src/
│   ├── App.tsx                                    # Lazy-load KitchenWorkspacePage on /kitchen & /preview/kitchen
│   ├── services/
│   │   └── inventoryApi.ts                        # Admin & Kitchen inventory API client + types
│   ├── admin/
│   │   ├── AdminWorkspacePage.tsx                 # Render InventoryManagementSection for 'inventory' tab
│   │   ├── AdminWorkspacePage.test.tsx
│   │   ├── InventoryManagementSection.tsx         # Admin CRUD, filters, batch drawer/accordion, restock & FIFO adjust
│   │   └── InventoryManagementSection.test.tsx
│   └── kitchen/
│       ├── KitchenWorkspacePage.tsx               # Chef workspace (Ingredientes active + Recetas/Pedidos upcoming)
│       └── KitchenWorkspacePage.test.tsx
```

**Structure Decision**: Extends the existing monorepo modular structure (`backend/src/main/java/com/comedor/<domain>/` and `frontend/src/<role>/`), reusing `frontend/src/components/ui/` primitives, `SecurityConfig` role rules, and `GlobalExceptionHandler` error formatting.

## Complexity Tracking

No constitution violations or exceptions required.
