# API & UI Contracts: Ingredient Inventory and Initial Stock (FIFO)

**Feature**: `004-ingredient-inventory-fifo` | **Date**: 2026-12-04

All endpoints return JSON, extract `establishmentId` exclusively from the authenticated JWT principal (`AuthenticatedUser.establishmentId()`), and return errors via `ApiErrorResponse` (`status`, `code`, `message`, `timestamp`) with Spanish user-facing messages.

---

## 1. Admin Inventory Endpoints (`/api/v1/admin/ingredients`)

**Authorization**: `ROLE_ADMIN` required (`401` unauthenticated, `403` for `CHEF`, `COUNTER_MANAGER`, `DINER`).

### `GET /api/v1/admin/ingredients`

Lists ingredients for the admin's establishment, including ordered batches (`created_at ASC, id ASC`).

- **Query params**:
  - `status` (optional, default `ACTIVE`): `ACTIVE` | `DISCONTINUED` | `ALL`
  - `q` (optional): case-insensitive substring filter on `name`
- **Response `200 OK`**:
```json
[
  {
    "id": "uuid",
    "name": "Tomate",
    "unit": "kg",
    "status": "ACTIVE",
    "totalStock": 8.000,
    "hasBatches": true,
    "batches": [
      {
        "id": "uuid",
        "initialQuantity": 5.000,
        "remainingQuantity": 0.000,
        "unitCost": 1000.00,
        "createdAt": "2026-12-04T19:00:00Z"
      },
      {
        "id": "uuid",
        "initialQuantity": 10.000,
        "remainingQuantity": 8.000,
        "unitCost": 1400.00,
        "createdAt": "2026-12-04T19:10:00Z"
      }
    ]
  }
]
```

### `POST /api/v1/admin/ingredients`

Creates a new ingredient (and Batch #1 if `initialStock > 0`).

- **Request**:
```json
{
  "name": "Tomate",
  "unit": "kg",
  "initialStock": 5.000,
  "unitCost": 1000.00
}
```
  - `initialStock`: required, `>= 0`.
  - `unitCost`: optional/ignored if `initialStock == 0`; required and `> 0` if `initialStock > 0`.
  - `unit`: required, one of `"g"`, `"kg"`, `"ml"`, `"l"`, `"unidad"`.
- **Responses**:
  - `201 Created`: returns created `AdminIngredientDto`.
  - `400 Bad Request`: invalid unit, blank name, negative `initialStock`, or missing/non-positive `unitCost` when `initialStock > 0`.
  - `409 Conflict`: duplicate ingredient name (case-insensitive) in the same establishment.

### `PUT /api/v1/admin/ingredients/{ingredientId}`

Updates an ingredient's `name` and/or `unit`.

- **Request**:
```json
{
  "name": "Tomate perita",
  "unit": "kg"
}
```
- **Responses**:
  - `200 OK`: returns updated `AdminIngredientDto`.
  - `400 Bad Request`: invalid fields.
  - `404 Not Found`: ingredient does not exist in caller's `establishmentId`.
  - `409 Conflict`: duplicate name (case-insensitive) OR attempting to change `unit` when `hasBatches == true`.

### `PATCH /api/v1/admin/ingredients/{ingredientId}/discontinue`

Marks an ingredient as `DISCONTINUED`, preserving all batches.

- **Responses**: `200 OK` (`AdminIngredientDto`), `404 Not Found`.

### `PATCH /api/v1/admin/ingredients/{ingredientId}/reactivate`

Marks a `DISCONTINUED` ingredient back to `ACTIVE`.

- **Responses**: `200 OK` (`AdminIngredientDto`), `404 Not Found`.

### `POST /api/v1/admin/ingredients/{ingredientId}/batches`

Adds a new purchase batch ("Ingresar stock") to an `ACTIVE` ingredient.

- **Request**:
```json
{
  "quantity": 10.000,
  "unitCost": 1400.00
}
```
- **Responses**:
  - `201 Created`: returns updated `AdminIngredientDto` with the new batch appended.
  - `400 Bad Request`: `quantity <= 0` or `unitCost <= 0`.
  - `404 Not Found`: ingredient not found in caller's establishment.
  - `409 Conflict`: ingredient is `DISCONTINUED`.

### `PATCH /api/v1/admin/ingredients/{ingredientId}/stock`

Manually adjusts total available stock ("Ajustar stock") on an `ACTIVE` ingredient.

- **Request**:
```json
{
  "targetStock": 8.000,
  "unitCost": null
}
```
  - `targetStock`: required, `>= 0`.
  - `unitCost`: required (`> 0`) only when `targetStock > currentTotalStock`; ignored when `targetStock <= currentTotalStock`.
- **Responses**:
  - `200 OK`: returns updated `AdminIngredientDto` reflecting FIFO deductions or new upward batch.
  - `400 Bad Request`: `targetStock < 0` or missing/non-positive `unitCost` when increasing stock.
  - `404 Not Found`: ingredient not found in caller's establishment.
  - `409 Conflict`: ingredient is `DISCONTINUED`.

---

## 2. Kitchen Read-Only Endpoint (`/api/v1/kitchen/ingredients`)

**Authorization**: `ROLE_CHEF` required (`401` unauthenticated, `403` for other roles).

### `GET /api/v1/kitchen/ingredients`

Lists only `ACTIVE` ingredients belonging to the chef's establishment, without unit costs or batch details.

- **Query params**:
  - `q` (optional): case-insensitive substring filter on `name`
- **Response `200 OK`**:
```json
[
  {
    "id": "uuid",
    "name": "Tomate",
    "unit": "kg",
    "totalStock": 8.000
  },
  {
    "id": "uuid",
    "name": "Albahaca",
    "unit": "g",
    "totalStock": 0.000
  }
]
```

---

## 3. Frontend Query & Surface Contracts

- **Admin Inventory (`frontend/src/admin/InventoryManagementSection.tsx`)**:
  - Query key: `['admin', 'ingredients', statusFilter]` with `staleTime: 30_000`.
  - Mutations immediately update/invalidate `['admin', 'ingredients']` and `['kitchen', 'ingredients']`.
  - Summary row: `name`, `unit`, `totalStock` (`IBM Plex Mono`, `tabular-nums`), `status` badge; no unit cost on the summary row; expandable detail showing batches (`createdAt`, `initialQuantity`, `remainingQuantity`, `unitCost`).
- **Kitchen Catalog (`frontend/src/kitchen/KitchenWorkspacePage.tsx`)**:
  - Lazy-loaded via `React.lazy` in `frontend/src/App.tsx`.
  - Query key: `['kitchen', 'ingredients']` with `staleTime: 0`.
  - Displays `ACTIVE` ingredients with `name`, `unit`, `totalStock`, name search, and `"Sin stock"` badge when `totalStock === 0`.
