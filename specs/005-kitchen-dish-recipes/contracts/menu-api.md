# API Contracts: Kitchen Dish Profiles & Media

**Feature**: `005-kitchen-dish-recipes` | **Base URL**: `/api/v1`

All error responses follow the repository's standard `ApiErrorResponse` format:

```json
{
  "code": "ERROR_CODE",
  "message": "Mensaje claro en español.",
  "fieldErrors": { "field": "Detalle de validación en español." },
  "timestamp": "2026-12-06T14:00:00Z"
}
```

## Security & Tenant Isolation

- `/api/v1/kitchen/dishes/**`: Requires authenticated JWT with `ROLE_CHEF`. `establishmentId` is extracted exclusively from `AuthenticatedUser` (never from request body/query). Non-`CHEF` roles receive `403 Forbidden`; unauthenticated requests receive `401 Unauthorized`; cross-establishment resource IDs return `404 Not Found`.
- `/api/v1/media/dishes/{imageId}`: Public read-only (`permitAll()`), returning binary image data for opaque UUIDs. Unknown IDs return `404 Not Found`.

---

## 1. List Kitchen Dishes

`GET /api/v1/kitchen/dishes`

**Query Parameters** (optional):
- `status`: `DRAFT` | `PENDING_REVIEW` (omit for all statuses visible to kitchen)
- `search`: case-insensitive substring filter on dish `name`

**Response `200 OK`**:
```json
[
  {
    "id": "b7f1e3a0-...",
    "name": "Milanesa con puré",
    "description": "Milanesa de ternera al horno acompañada de puré cremoso.",
    "status": "DRAFT",
    "photoUrl": "/api/v1/media/dishes/8c9a2f10-...",
    "ingredientCount": 3,
    "hasDiscontinuedIngredients": false,
    "hasOutOfStockIngredients": true,
    "updatedAt": "2026-12-06T14:10:00Z"
  }
]
```

> Note: Zero cost, batch, or price fields are included.

---

## 2. Get Dish Detail

`GET /api/v1/kitchen/dishes/{id}`

**Response `200 OK`**:
```json
{
  "id": "b7f1e3a0-...",
  "name": "Milanesa con puré",
  "description": "Milanesa de ternera al horno acompañada de puré cremoso.",
  "status": "DRAFT",
  "photoUrl": "/api/v1/media/dishes/8c9a2f10-...",
  "ingredients": [
    {
      "ingredientId": "11a2b3c4-...",
      "ingredientName": "Carne vacuna",
      "unit": "KILOGRAM",
      "unitLabel": "kg",
      "quantity": 0.250,
      "ingredientStatus": "ACTIVE",
      "totalStock": 5.000,
      "outOfStock": false
    },
    {
      "ingredientId": "22b3c4d5-...",
      "ingredientName": "Papa",
      "unit": "KILOGRAM",
      "unitLabel": "kg",
      "quantity": 0.300,
      "ingredientStatus": "ACTIVE",
      "totalStock": 0.000,
      "outOfStock": true
    }
  ],
  "createdAt": "2026-12-06T14:00:00Z",
  "updatedAt": "2026-12-06T14:10:00Z"
}
```

**Errors**: `404 DISH_NOT_FOUND` (missing or belongs to another establishment).

---

## 3. Create Base Dish Profile in Draft (Step 1)

`POST /api/v1/kitchen/dishes`

**Request Body** (`application/json`):
```json
{
  "name": "Milanesa con puré",
  "description": "Milanesa de ternera al horno acompañada de puré cremoso."
}
```

**Validation**:
- `name`: required, non-blank, max 120 chars, trimmed, unique case-insensitively within the establishment.
- `description`: required, non-blank, max 1000 chars, trimmed.

**Response `201 Created`**: Returns full `KitchenDishDetailDto` with `status: "DRAFT"`, `photoUrl: null`, `ingredients: []`.

**Errors**:
- `400 VALIDATION_ERROR`: blank or too-long `name`/`description`.
- `409 DISH_NAME_ALREADY_EXISTS`: `"Ya existe un plato con ese nombre en este establecimiento."`

---

## 4. Update Base Dish Profile in Draft (Step 1)

`PUT /api/v1/kitchen/dishes/{id}`

**Request Body** (`application/json`):
```json
{
  "name": "Milanesa napolitana con puré",
  "description": "Milanesa de ternera al horno con salsa de tomate, mozzarella y puré."
}
```

**Response `200 OK`**: Returns updated `KitchenDishDetailDto`.

**Errors**:
- `400 VALIDATION_ERROR`: invalid `name`/`description`.
- `404 DISH_NOT_FOUND`: missing or cross-establishment.
- `409 DISH_NOT_EDITABLE`: `"Este plato ya fue enviado a revisión y es de solo lectura."`
- `409 DISH_NAME_ALREADY_EXISTS`: duplicate name within establishment.

---

## 5. Upload / Replace Dish Photo in Draft (Step 1)

`PUT /api/v1/kitchen/dishes/{id}/photo`

**Request**: `multipart/form-data` with field `file` (`JPG`, `PNG`, or `WebP`, `<= 5 MB`).

**Response `200 OK`**: Returns updated `KitchenDishDetailDto` with new `photoUrl` (`/api/v1/media/dishes/{newImageId}`). Previous image record (if any) is deleted atomically.

**Errors**:
- `400 INVALID_IMAGE_FORMAT`: `"La foto debe ser una imagen válida en formato JPG, PNG o WebP."`
- `400 FILE_TOO_LARGE`: `"La imagen supera el tamaño máximo permitido de 5 MB."`
- `404 DISH_NOT_FOUND`: missing or cross-establishment.
- `409 DISH_NOT_EDITABLE`: dish is not in `DRAFT`.

---

## 6. Replace Recipe Ingredients in Draft (Step 2)

`PUT /api/v1/kitchen/dishes/{id}/ingredients`

**Request Body** (`application/json`):
```json
{
  "ingredients": [
    { "ingredientId": "11a2b3c4-...", "quantity": 0.250 },
    { "ingredientId": "22b3c4d5-...", "quantity": 0.300 }
  ]
}
```

**Validation**:
- `ingredients` list may be empty while saving a draft in progress (clearing items), or contain `>= 1` entries.
- Each `ingredientId` must be unique in the payload (no unconsolidated duplicates).
- Each `ingredientId` must exist in the chef's establishment and have `status == ACTIVE`.
- Each `quantity` must be `> 0` with at most 3 decimal places (`scale <= 3`), expressed in the ingredient's base inventory unit.

**Response `200 OK`**: Returns updated `KitchenDishDetailDto` reflecting the saved ingredients and live availability (`outOfStock`, `totalStock`).

**Errors**:
- `400 VALIDATION_ERROR`: non-positive quantity, `> 3` decimal places, or missing fields.
- `400 DUPLICATE_RECIPE_INGREDIENT`: `"No puedes agregar el mismo ingrediente más de una vez en la receta."`
- `400 INGREDIENT_DISCONTINUED`: `"No puedes asignar ingredientes discontinuados a la receta."`
- `404 INGREDIENT_NOT_FOUND` / `404 DISH_NOT_FOUND`: unknown or cross-establishment resource.
- `409 DISH_NOT_EDITABLE`: dish is not in `DRAFT`.

---

## 7. Submit Dish for Administrator Review (Step 3)

`POST /api/v1/kitchen/dishes/{id}/submit`

**Request Body**: None.

**Response `200 OK`**: Returns updated `KitchenDishDetailDto` with `status: "PENDING_REVIEW"`.

**Errors**:
- `404 DISH_NOT_FOUND`: missing or cross-establishment.
- `409 DISH_NOT_EDITABLE`: `"Este plato ya fue enviado a revisión."`
- `422 DISH_INCOMPLETE_FOR_REVIEW`: Dish stays in `DRAFT`; `fieldErrors` lists every unmet requirement in Spanish:
  ```json
  {
    "code": "DISH_INCOMPLETE_FOR_REVIEW",
    "message": "Completa los requisitos pendientes antes de enviar el plato a revisión.",
    "fieldErrors": {
      "photo": "Debes subir una foto del plato antes de enviarlo a revisión.",
      "ingredients": "Debes asignar al menos un ingrediente a la receta.",
      "discontinuedIngredients": "Quita o reemplaza los ingredientes discontinuados: Tomate."
    },
    "timestamp": "2026-12-06T14:20:00Z"
  }
  ```

---

## 8. Delete Draft Dish

`DELETE /api/v1/kitchen/dishes/{id}`

**Response `204 No Content`**: Deletes the `DRAFT` dish, its `dish_ingredients` rows, and its stored `dish_images` record (if any).

**Errors**:
- `404 DISH_NOT_FOUND`: missing or cross-establishment.
- `409 DISH_NOT_EDITABLE`: `"No puedes eliminar un plato que ya fue enviado a revisión."`

---

## 9. Serve Stored Dish Photo (Public Media Endpoint)

`GET /api/v1/media/dishes/{imageId}`

**Response `200 OK`**:
- Headers:
  - `Content-Type`: `image/jpeg` | `image/png` | `image/webp`
  - `Cache-Control`: `public, max-age=31536000, immutable`
  - `X-Content-Type-Options`: `nosniff`
- Body: Raw image bytes.

**Errors**: `404 NOT_FOUND` if `imageId` does not exist.
