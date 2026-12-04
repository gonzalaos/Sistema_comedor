# Quickstart Validation Guide: Ingredient Inventory and Initial Stock (FIFO)

**Feature**: `004-ingredient-inventory-fifo` | **Date**: 2026-12-04

## Prerequisites

- Java 21, Maven Wrapper (`./backend/mvnw`), Node.js / npm (`frontend/`).
- Local PostgreSQL running (via Docker Compose or local service) for manual E2E runs; automated tests run isolated via H2/Mockito (backend) and Vitest/RTL (frontend).

## 1. Automated Verification Commands

### Backend (JUnit 5 + Mockito + MockMvc)

```bash
./backend/mvnw -B -f backend/pom.xml test -Daether.syncContext.named.factory=noop
```

**Expected outcome**: All existing tests plus new `inventory` unit/controller/RBAC/FIFO tests pass with 0 failures and 0 skipped tests.

### Frontend (Vitest + React Testing Library + Vite Build)

```bash
npm --prefix frontend test -- --run && npm --prefix frontend run build
```

**Expected outcome**: All Vitest suites pass and `vite build` produces a separate lazy chunk for `KitchenWorkspacePage`.

## 2. End-to-End Validation Scenarios

1. **Create with zero stock & positive stock (`Admin 4.1.1`)**:
   - Log in at `/staff/login` as `ADMIN`, open **Inventario** in `/admin`.
   - Create `Sal` (`kg`, `initialStock = 0`) without providing `unitCost` -> saved as `ACTIVE` with `0` stock and 0 batches.
   - Create `Tomate` (`kg`, `initialStock = 5`, `unitCost = 1000`) -> saved as `ACTIVE` with `5 kg` total stock and Batch #1 (`5 kg`, `$ 1.000,00`).
2. **Batch restock & FIFO downward adjustment (`Admin 4.1.2`)**:
   - On `Tomate`, click **Ingresar stock** (`quantity = 10`, `unitCost = 1400`) -> total stock becomes `15 kg`, expandable detail shows both batches.
   - Click **Ajustar stock** and set `targetStock = 8` -> total stock becomes `8 kg`; expanding batches shows Batch #1 `remainingQuantity = 0` and Batch #2 `remainingQuantity = 8` (`$ 1.400,00`).
   - Attempt `targetStock = -1` -> rejected with Spanish validation error.
   - Attempt upward adjustment to `targetStock = 12` with `unitCost = 1500` -> creates Batch #3 (`4 kg`, `$ 1.500,00`), total stock `12 kg`.
3. **Unit edit lock & Discontinue/Reactivate (`Admin 4.1.1`)**:
   - Attempt to change `Tomate` unit from `kg` to `g` -> rejected because batches already exist.
   - Discontinue `Tomate` -> disappears from default `ACTIVE` filter, appears under `DISCONTINUED` filter, and blocks restock/adjustment until reactivated.
4. **Chef Read-Only Catalog (`Chef 2.1.1`)**:
   - Log in as `CHEF` of the same establishment -> `/kitchen` shows `Sal` with `"Sin stock"` badge, omits discontinued ingredients, hides unit costs/batches, and filters cleanly by name.
   - Verify a `CHEF` token receives `403 Forbidden` on `/api/v1/admin/ingredients/**`.
