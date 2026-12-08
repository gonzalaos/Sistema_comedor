# Phase 0 Research: Dish Profiles and Recipe Creation in Kitchen

**Feature**: `005-kitchen-dish-recipes` | **Date**: 2026-12-06

## 1. Decoupled Image Storage Adapter (`ImageStorageService`)

- **Decision**: Define a storage port interface `ImageStorageService` in `com.comedor.shared.storage` (`store(byte[] content, String contentType)`, `findById(UUID imageId)`, `delete(UUID imageId)`) backed by a default PostgreSQL adapter (`PostgresImageStorageService`) storing binary image payloads in a dedicated `dish_images` table (`BYTEA`, `content_type`, `size_bytes`, `created_at`).
- **Rationale**:
  - Complies strictly with Constitution Principle I ("image storage MUST be decoupled behind explicit Java interfaces with mockable/sandbox adapters for local development and automated tests").
  - Render's free web service tier uses ephemeral filesystem storage; storing images in PostgreSQL 16 (already provisioned locally via Docker Compose and in production via `render.yaml`) guarantees persistence across redeploys and container restarts with zero external cloud credentials or billing dependencies.
  - Because `dish_images` is separated from `dishes`, listing dishes (`GET /api/v1/kitchen/dishes`) never fetches `BYTEA` payloads, keeping list queries lightweight.
  - Future migration to S3, Cloudflare R2, or Cloudinary requires only implementing a new `ImageStorageService` adapter bean without modifying `MenuService` or controllers.
- **Alternatives considered**:
  - *Local filesystem storage*: Rejected because uploaded photos would be lost on Render free tier redeploys or sleep cycles.
  - *Cloudinary / S3 / Supabase Storage*: Deferred because it adds external account provisioning and secret management overhead for Sprint 2; the `ImageStorageService` interface preserves this upgrade path cleanly.

## 2. Image Validation (MIME Type, Magic Bytes, and 5 MB Limit)

- **Decision**: Validate uploaded files in two layers:
  1. Configure `spring.servlet.multipart.max-file-size=6MB` and `spring.servlet.multipart.max-request-size=7MB` in `application.yml`, plus handle `MaxUploadSizeExceededException` in `GlobalExceptionHandler` returning `400 Bad Request` (`FILE_TOO_LARGE`) with a Spanish message (`"La imagen supera el tamaño máximo permitido de 5 MB."`).
  2. In `DishImageValidator` (called inside `KitchenDishService`), enforce exact `<= 5 * 1024 * 1024` bytes (`5 MB`), non-empty content, and verify actual file magic bytes (`FF D8 FF` for JPEG, `89 50 4E 47 0D 0A 1A 0A` for PNG, `RIFF....WEBP` for WebP) rather than trusting client-supplied `Content-Type` headers alone.
- **Rationale**: Magic-byte validation prevents spoofed extensions or non-image payloads (e.g., SVG/HTML/PDF renamed to `.jpg`), while setting Spring's multipart limit slightly above `5 MB` ensures business validation catches slightly oversized uploads cleanly and `MaxUploadSizeExceededException` catches massive uploads with consistent Spanish `ApiErrorResponse` JSON.
- **Alternatives considered**:
  - *Validating `MultipartFile.getContentType()` only*: Rejected because MIME headers can be spoofed or inconsistently populated across browsers.

## 3. Public Media Serving Strategy (`GET /api/v1/media/dishes/{imageId}`)

- **Decision**: Serve stored dish images through a dedicated public read-only endpoint `GET /api/v1/media/dishes/{imageId}` (`permitAll()` in `SecurityConfig`) returning raw bytes with `Content-Type` (`image/jpeg`, `image/png`, `image/webp`), `X-Content-Type-Options: nosniff`, and `Cache-Control: public, max-age=31536000, immutable`. Whenever a chef replaces a draft's photo, generate a brand-new `UUID` `imageId` and delete the previous image record in the same transaction.
- **Rationale**:
  - Browser `<img src="...">` elements cannot attach `Authorization: Bearer` headers. Serving by opaque random UUID allows native `<img>` rendering across `/kitchen`, `/admin` (Module 3), and the diner catalog (Sprint 3) without `fetch` + `URL.createObjectURL` memory-leak workarounds.
  - Generating a new `imageId` on every replacement guarantees instant cache busting while still leveraging aggressive browser caching.
  - Frontend exposes a `resolveMediaUrl(path)` helper in `apiClient.ts` so relative paths like `/api/v1/media/dishes/{imageId}` resolve properly against `VITE_API_BASE_URL` in production and `/api/v1` proxy in local dev.
- **Alternatives considered**:
  - *Authenticated endpoint fetched as Blob + `ObjectURL`*: Rejected for adding unnecessary client complexity and object-URL lifecycle bugs without solving Module 3 / Sprint 3 public image rendering.

## 4. Dish Name Uniqueness & Atomic Recipe Ingredient Replacement

- **Decision**:
  - Normalize dish names by trimming surrounding whitespace (`name.trim()`) before persistence and enforce case-insensitive uniqueness per establishment via a PostgreSQL functional unique index `uq_dishes_establishment_lower_name ON dishes (establishment_id, LOWER(TRIM(name)))`, paired with service-level pre-check returning `409 Conflict` (`DISH_NAME_ALREADY_EXISTS`).
  - Handle Step 2 recipe updates via `PUT /api/v1/kitchen/dishes/{id}/ingredients` accepting the full desired ingredient list `[{ ingredientId, quantity }]` and replacing the dish's rows atomically inside a single `@Transactional` method (flushing deletes before inserts to satisfy `uq_dish_ingredients_dish_ingredient`).
- **Rationale**:
  - Full-list replacement in Step 2 matches the 3-step wizard UX cleanly, eliminates partial add/remove race conditions, and allows validating duplicates, `quantity > 0` (scale `<= 3`), same-establishment ownership, and `ACTIVE` ingredient status in one atomic pass.
  - Because `dishes` uses `photo_image_id` and `status` (`DRAFT`, `PENDING_REVIEW`, ready for future `PUBLISHED` and `NEEDS_CORRECTION`), Module 3 (`AdminMenuController`) and Sprint 5 (`NEEDS_CORRECTION`) can extend `Dish` directly without schema rewrites.
- **Alternatives considered**:
  - *Separate POST/PATCH/DELETE endpoints per recipe line item*: Rejected because it complicates draft editing and makes atomic duplicate/precision validation noisier in a multi-step wizard.

## 5. Structured Submission Validation (`POST /api/v1/kitchen/dishes/{id}/submit`)

- **Decision**: Evaluate all submission preconditions together in `KitchenDishService.submitDishForReview(...)` rather than failing on the first unmet rule:
  1. `name` and `description` non-blank.
  2. `photoImageId != null`.
  3. At least one `DishIngredient` exists.
  4. Every referenced `Ingredient` has `status == IngredientStatus.ACTIVE` (collecting names/IDs of any `DISCONTINUED` ingredients).
  If any check fails, throw `ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "DISH_INCOMPLETE_FOR_REVIEW", message, fieldErrors)` listing each unmet requirement in Spanish (e.g., `photo`, `ingredients`, `discontinuedIngredients`) so the Step 3 review screen can render actionable jump-back links to Step 1 or Step 2.
- **Rationale**: Matches `FR-012` and `FR-013` by giving the chef complete, single-pass feedback on everything missing or discontinued instead of forcing repeated failed clicks.
- **Alternatives considered**:
  - *Fail-fast single error string*: Rejected because a chef missing both a photo and ingredients would have to fix one issue, re-submit, and discover the second issue afterward.

## 6. Frontend `/kitchen` Architecture, `FormData` Client, and `impeccable` Governance

- **Decision**:
  - Extend `frontend/src/api/apiClient.ts` so `put` (or dedicated `putFormData`) passes `FormData` bodies directly without `JSON.stringify`, and export `resolveMediaUrl(path: string | null): string | null`.
  - Enable the `"Recetas"` tab in `KitchenWorkspacePage.tsx` (switching cleanly between `"Ingredientes"` and `"Recetas"` while keeping `"Pedidos"` as upcoming `"Sprint 4"`).
  - Inside `"Recetas"`, render `KitchenRecipesSection` which toggles cleanly between:
    - **Recipe List View**: search input + status filter pills (`Todos`, `Borrador`, `Pendiente de revisión`) + dish cards/rows showing thumbnail (or placeholder icon), name, status badge, ingredient count, and discontinued-ingredient warning badge if applicable.
    - **Integrated 3-Step Wizard (`DishRecipeWizard`)** for `DRAFT` creation/editing: interactive stepper (`1. Ficha base` → `2. Ingredientes` → `3. Revisión y envío`) with `"Volver a recetas"` navigation, inline photo upload preview, active ingredient selector showing base unit and `"Sin stock"` indicator, and Step 3 pre-submission checklist.
    - **Read-Only Detail View (`DishReadOnlyDetail`)** for `PENDING_REVIEW` dishes: full inspection of base info, photo, and recipe ingredients with zero edit/withdraw/delete controls.
  - Maintain `staleTime: 0` on kitchen dish and ingredient queries so stock `"Sin stock"` indicators and admin-discontinued ingredients appear immediately on navigation or refresh.
- **Rationale**: Preserves the calm, high-legibility operational aesthetic of `/kitchen` ("Porcelana & Azul Real", `8px/6px` border radius, `DM Sans` + `IBM Plex Mono` `tabular-nums`, `@phosphor-icons/react`, zero emojis) while giving ample horizontal space for photo previews and ingredient quantity tables on both desktop and kitchen tablets.
- **Alternatives considered**:
  - *Modal/Drawer wizard over the list*: Rejected during design review because photo upload, ingredient selection, and Step 3 review benefit from full-width integrated views with clean back navigation.
