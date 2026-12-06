# Quickstart Validation Guide: Dish Profiles and Recipe Creation in Kitchen

**Feature**: `005-kitchen-dish-recipes` | **Date**: 2026-12-06

See [data-model.md](./data-model.md) for schema invariants and [contracts/menu-api.md](./contracts/menu-api.md) for exact HTTP contracts.

## Prerequisites

- Java 21, Maven Wrapper (`./backend/mvnw`), Node.js / npm (`frontend/`).
- Local PostgreSQL 16 running (Docker Compose or local service) with Flyway migrations `V1`–`V5` applied for manual E2E runs.
- At least one `ADMIN` and one `CHEF` account in the same establishment, plus active ingredients (including one with `0` stock) and one discontinued ingredient from Module 1.

## 1. Automated Verification Commands

### Backend (JUnit 5 + Mockito + MockMvc)

```bash
./backend/mvnw -B -f backend/pom.xml test -Daether.syncContext.named.factory=noop
```

**Expected outcome**: All existing tests plus new `shared.storage` (`PostgresImageStorageService`, `DishImageValidator`, `MediaController`) and `menu` (`KitchenDishService`, `KitchenDishController`, RBAC, tenant isolation, submission validation) suites pass with 0 failures and 0 skipped tests.

### Frontend (Vitest + React Testing Library + Vite Build)

```bash
npm --prefix frontend test -- --run && npm --prefix frontend run build
```

**Expected outcome**: All Vitest suites (including `KitchenWorkspacePage`, `KitchenRecipesSection`, `DishRecipeWizard`, `DishReadOnlyDetail`, and `apiClient`) pass, and `vite build` succeeds keeping `KitchenWorkspacePage` in its lazy-loaded chunk.

## 2. End-to-End Validation Scenarios

1. **Step 1 — Create Draft Without Photo & Duplicate Guard (`Chef 2.2.1`)**:
   - Log in at `/staff/login` as `CHEF`, open `/kitchen`, and switch to the **"Recetas"** tab.
   - Click **"Nueva receta"**, enter `"Milanesa con puré"` and a valid description without uploading a photo, and save Step 1.
   - Confirm the dish appears under the **"Borrador"** filter and can be found via name search.
   - Attempt to create `" milanesa con puré "` -> rejected with Spanish duplicate-name error.
2. **Step 1 — Photo Validation & Replacement (`Chef 2.2.1`)**:
   - Attempt uploading a `.txt`/`.svg` or `> 5 MB` file -> rejected with Spanish validation error.
   - Upload a valid `JPG`/`PNG`/`WebP` photo (`<= 5 MB`) -> preview renders immediately via `/api/v1/media/dishes/{imageId}`.
3. **Step 2 — Assign Active Ingredients & Stock Warning (`Chef 2.2.2`)**:
   - Advance to Step 2, verify discontinued ingredients are absent from the selector and no unit costs or batch details are shown.
   - Select an active ingredient with stock `> 0` (`0.250 kg`) and an active ingredient with stock `0` (`0.300 kg`, displaying `"Sin stock"`).
   - Attempt entering `0`, `-1`, or adding a duplicate ingredient -> blocked with Spanish validation feedback.
   - Save Step 2 and confirm ingredients persist on reload.
4. **Step 3 — Blocked Submission on Discontinued Ingredient & Missing Photo (`Chef 2.2.4`)**:
   - On a draft without a photo or ingredients, attempt **"Enviar a revisión"** -> blocked with explicit Spanish list of missing items.
   - As `ADMIN`, discontinue one of the ingredients assigned to `"Milanesa con puré"`. Return as `CHEF` -> Step 3 highlights the discontinued ingredient and blocks submission until the chef removes/replaces it in Step 2.
5. **Step 3 — Valid Submission & Read-Only Lock (`Chef 2.2.4`)**:
   - With valid base fields, photo, and active ingredients, click **"Enviar a revisión"** -> status transitions to **"Pendiente de revisión"**.
   - Re-open the dish from the list -> renders in read-only detail view with no edit, withdraw, or delete actions; direct `PUT`/`DELETE` calls return `409 Conflict`.
6. **Draft Deletion & RBAC Isolation**:
   - Create a temporary draft and delete it -> removed from `"Recetas"` list.
   - Verify `ADMIN`, `COUNTER_MANAGER`, and `DINER` tokens receive `403 Forbidden` on `/api/v1/kitchen/dishes/**`, and a `CHEF` from Establishment B cannot view or mutate dishes of Establishment A (`404 Not Found`).
