# Feature Specification: Dish Profiles and Recipe Creation in Kitchen

**Feature Branch**: `spec-005-kitchen-dish-recipes`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Implement Module 2 of Sprint 2 ('Dish Profiles and Recipe Creation in Kitchen') defined in Documentos/Cronograma.md and Documentos/Backlog_Chef.md (user stories 2.2.1, 2.2.2, and 2.2.4), working on a new feature branch created from sprint-2 (to be merged back into sprint-2 afterward)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create and Manage Dish Base Profiles in Draft (Priority: P1)

An authenticated chef opens the `"Recetas"` section inside their establishment's kitchen workspace to view, search, and filter their establishment's dish profiles (`Todos`, `Borrador`, `Pendiente de revisión`) and create or maintain base dish profiles in `Borrador` status as Step 1 of the recipe creation flow. Each base profile captures a unique dish name (case-insensitive within the establishment), a detailed description, and an optional dish photo uploaded from the chef's device (JPG, PNG, or WebP). While a dish remains in `Borrador`, the chef can edit its base details, upload or replace its photo, or delete the draft.

**Why this priority**: A dish base profile is the foundational record required before a chef can assign recipe ingredients or submit a dish for administrator review, costing, and catalog publication.

**Independent Test**: Can be fully tested by logging in as a chef, opening `"Recetas"`, creating a dish draft with name and description (both without a photo and with a valid JPG/PNG/WebP photo), verifying it appears under the `"Borrador"` filter and name search, editing its base fields and photo, deleting a draft, and confirming duplicate names within the same establishment and cross-establishment access are rejected.

**Acceptance Scenarios**:

1. **Given** an authenticated chef in the `"Recetas"` section of their kitchen workspace, **When** they start Step 1 of dish creation, enter a unique name (case-insensitive within their establishment) and a non-empty description, and save without uploading a photo, **Then** the system creates the dish profile in `Borrador` status and allows advancing to Step 2.
2. **Given** an authenticated chef creating or editing a dish profile in `Borrador` status, **When** they upload a valid image file from their device (`JPG`, `PNG`, or `WebP` within the maximum size limit of `5 MB`) and save, **Then** the system stores the photo with the dish profile and displays a visual preview.
3. **Given** an authenticated chef creating or editing a dish profile, **When** they omit the required name or description, enter a name that already exists in their establishment (regardless of letter casing or status), or select an unsupported file type or oversized image, **Then** the system blocks saving and displays a clear Spanish validation message highlighting the issue.
4. **Given** an existing dish profile in `Borrador` status belonging to the chef's establishment, **When** the chef chooses to edit its base details or delete the draft, **Then** edits are saved immediately and deleted drafts are permanently removed from the establishment's recipe list.
5. **Given** multiple dish profiles in the chef's establishment across `Borrador` and `Pendiente de revisión` statuses, **When** the chef searches by dish name or filters by status (`Todos`, `Borrador`, `Pendiente de revisión`), **Then** the list shows only matching dishes belonging to their establishment, or a clear Spanish empty state when no dishes match.

---

### User Story 2 - Assign Recipe Ingredients and Quantities per Serving (Priority: P1)

In Step 2 of the dish creation and editing flow, an authenticated chef assigns the exact list of active ingredients from their establishment's inventory and the required quantity per serving (`> 0`, supporting up to 3 decimal places) expressed strictly in each ingredient's base inventory unit (`g`, `kg`, `ml`, `l`, `unidad`). The chef can add, update, or remove ingredients while the dish is in `Borrador`, see clear `"Sin stock"` indicators on active ingredients that currently have zero stock, and is prevented from adding unconsolidated duplicate ingredients.

**Why this priority**: Linking exact active ingredients and per-serving quantities to each dish is essential for downstream raw material costing by administrators and automated stock deduction upon paid orders.

**Independent Test**: Can be fully tested by opening an existing `Borrador` dish profile at Step 2, adding multiple active ingredients (including one with `0` stock showing a `"Sin stock"` warning) with positive decimal quantities in their base inventory units, attempting to add a duplicate ingredient or a non-positive quantity (confirming rejection), editing quantities, removing an ingredient, and verifying no ingredient costs or purchase batches are visible.

**Acceptance Scenarios**:

1. **Given** a dish profile in `Borrador` status and active ingredients in the establishment's inventory, **When** the chef selects one or more active ingredients, enters a positive quantity per serving (`> 0`, up to 3 decimal places) in each ingredient's base inventory unit, and saves Step 2, **Then** the system persists the recipe ingredients linked to the dish.
2. **Given** an active ingredient in the establishment's inventory whose current stock is `0`, **When** the chef selects it while authoring a recipe, **Then** the system allows adding it to the recipe and displays a clear `"Sin stock"` visual indicator alongside it.
3. **Given** a chef editing the ingredient list of a `Borrador` dish, **When** they enter a quantity less than or equal to `0`, exceed the supported decimal precision, or attempt to add an ingredient that is already present in the recipe without consolidating it, **Then** the system prevents saving and shows a clear Spanish validation error.
4. **Given** a discontinued ingredient in the establishment's inventory, **When** the chef opens the ingredient selector in Step 2, **Then** the discontinued ingredient is excluded from selection and cannot be added to new or edited recipes.
5. **Given** an authenticated chef viewing or editing a recipe's ingredients, **When** the ingredient selector and recipe lines render, **Then** each ingredient displays only its name, base unit, current availability indicator, and assigned quantity, without exposing unit costs, purchase batch details, raw material cost, or selling price.

---

### User Story 3 - Submit Complete Dish Profile for Administrator Review (Priority: P1)

In Step 3 of the dish workflow, an authenticated chef reviews the complete dish profile (base details, photo, and recipe ingredients) and submits it for administrator costing and publication. Upon valid submission, the dish transitions from `Borrador` to `Pendiente de revisión` and becomes read-only for the chef while awaiting administrator review. If any required information is missing or if an assigned ingredient was discontinued while the dish was in draft, the system blocks submission and explicitly identifies what must be fixed.

**Why this priority**: Controlled handoff from kitchen drafting to administrator review ensures administrators only receive complete, valid recipes with active ingredients ready for costing and pricing in the next module.

**Independent Test**: Can be fully tested by attempting to submit incomplete drafts (missing photo, missing ingredients, or containing an ingredient subsequently discontinued by an administrator) and verifying each is blocked with explicit Spanish guidance, then completing the dish and submitting it to verify its status changes to `Pendiente de revisión` and all edit, withdraw, and delete actions are blocked for the chef.

**Acceptance Scenarios**:

1. **Given** a `Borrador` dish profile with a valid name, description, uploaded photo, and at least one active assigned ingredient, **When** the chef reviews Step 3 and confirms `"Enviar a revisión"`, **Then** the dish status changes to `Pendiente de revisión`, the dish appears under the `"Pendiente de revisión"` filter, and the dish becomes read-only for the chef.
2. **Given** a `Borrador` dish profile that is missing its photo, missing required base fields, or has zero ingredients assigned, **When** the chef attempts to submit it for review, **Then** the system blocks the submission and lists the specific missing requirements in Spanish so the chef can return to Step 1 or Step 2 to complete them.
3. **Given** a `Borrador` dish profile whose recipe includes an ingredient that was later marked as `Discontinued` by an administrator, **When** the chef views the dish or attempts to submit it for review, **Then** the system highlights the discontinued ingredient and blocks submission until the chef removes or replaces it.
4. **Given** a dish profile already in `Pendiente de revisión` status, **When** the chef opens it from the `"Recetas"` list, **Then** the chef can inspect its full details, photo, and ingredient list in read-only mode, and any attempt to edit, withdraw back to draft, or delete the dish is blocked.

---

### Edge Cases

- **Duplicate dish names with different casing or surrounding whitespace**: Creating or renaming a dish to `" milanesa "` when `"Milanesa"` already exists in the same establishment (in `Borrador` or `Pendiente de revisión`) is rejected; identical names in different establishments are allowed.
- **Draft saved without photo, then submitted**: A chef can save Step 1 without a photo and add ingredients in Step 2, but Step 3 MUST block `"Enviar a revisión"` until a valid photo is uploaded.
- **Ingredient discontinued mid-draft**: If an administrator discontinues an ingredient already referenced by a `Borrador` dish, the dish remains editable so the chef can remove or replace that ingredient, while submission is blocked until no discontinued ingredients remain in the recipe.
- **Ingredient discontinued after submission**: If an ingredient is discontinued after a dish is already in `Pendiente de revisión`, the submitted dish remains intact and read-only for the chef (to be handled during administrator review in subsequent modules).
- **Invalid or corrupted image files**: Uploading a non-image file, an unsupported format (e.g., GIF, SVG, PDF), or a file exceeding `5 MB` is rejected with a clear Spanish error message without modifying the existing dish photo.
- **Replacing a draft photo**: Uploading a new valid photo on a `Borrador` dish replaces the previous photo cleanly without losing the dish's name, description, or assigned ingredients.
- **Decimal precision and non-positive quantities**: Entering `0`, negative numbers, non-numeric values, or quantities with more than 3 decimal places in Step 2 is rejected with a clear Spanish validation message.
- **Cross-establishment and cross-role isolation**: A chef from Establishment A cannot view, create, edit, delete, or submit dishes belonging to Establishment B; `ADMIN`, `COUNTER_MANAGER`, `DINER`, and unauthenticated users are denied access to kitchen dish creation, editing, deletion, and submission actions.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST enable the `"Recetas"` section inside the kitchen workspace alongside `"Ingredientes"` exclusively for authenticated `CHEF` users scoped to their assigned establishment.
- **FR-002**: System MUST display a list of the establishment's dish profiles in `"Recetas"` with name search and status filtering (`Todos`, `Borrador`, `Pendiente de revisión`), including explicit Spanish loading, empty, and error states.
- **FR-003**: System MUST structure dish creation and editing as a guided 3-step workflow: Step 1 (Base Profile), Step 2 (Recipe Ingredients), and Step 3 (Review & Submit).
- **FR-004**: In Step 1, system MUST allow an authenticated `CHEF` to create a dish profile in `Borrador` (`DRAFT`) status with a required non-blank `name` and required non-blank `description`, and an optional dish `photo`.
- **FR-005**: System MUST enforce case-insensitive uniqueness of dish names within each establishment (trimming leading/trailing whitespace before comparison) across all existing dishes of that establishment.
- **FR-006**: System MUST allow an authenticated `CHEF` to upload and replace a dish photo from their device on a `Borrador` dish, validating that the file is a `JPG`, `PNG`, or `WebP` image not exceeding `5 MB`, and rejecting invalid files with a clear Spanish error message.
- **FR-007**: In Step 2, system MUST allow an authenticated `CHEF` to assign, update, and remove ingredients on a `Borrador` dish using only `Active` ingredients belonging to the same establishment.
- **FR-008**: System MUST require every assigned recipe ingredient to have a quantity per serving strictly greater than `0` (supporting up to 3 decimal places) expressed in the ingredient's own base inventory unit (`g`, `kg`, `ml`, `l`, `unidad`), without cross-unit conversion.
- **FR-009**: System MUST prevent duplicate entries of the same ingredient within a single dish recipe, requiring the chef to update the existing entry's quantity rather than adding duplicates.
- **FR-010**: System MUST allow assigning `Active` ingredients whose current total stock is `0` to a recipe, while displaying a clear `"Sin stock"` visual indicator for those ingredients.
- **FR-011**: System MUST allow an authenticated `CHEF` to edit base fields, replace the photo, modify recipe ingredients, or delete a dish profile while its status is `Borrador` (`DRAFT`).
- **FR-012**: In Step 3, system MUST allow an authenticated `CHEF` to submit a `Borrador` dish for administrator review (`Enviar a revisión`), transitioning its status to `Pendiente de revisión` (`PENDING_REVIEW`) only when all of the following conditions are met:
  - Required base fields (`name` and `description`) are present and valid.
  - A valid dish photo has been uploaded.
  - At least one recipe ingredient is assigned with a valid positive quantity.
  - Every assigned ingredient is currently `Active` in the establishment's inventory.
- **FR-013**: When a chef attempts to submit an incomplete dish or a dish containing a subsequently discontinued ingredient, system MUST block the transition, keep the dish in `Borrador`, highlight any discontinued ingredients, and display clear Spanish feedback explaining every unmet requirement.
- **FR-014**: Once a dish transitions to `Pendiente de revisión` (`PENDING_REVIEW`), system MUST enforce read-only access for the `CHEF` role (allowing full inspection of base details, photo, and ingredients while blocking edits, status withdrawal, and deletion).
- **FR-015**: System MUST model dish lifecycle states cleanly so future statuses (`Publicado` in Sprint 2 Module 3 and `Requiere corrección` in Sprint 5) can be added without breaking existing dish records or workflows.
- **FR-016**: System MUST enforce strict `CHEF`-only authorization and strict `establishment_id` isolation across all dish profile, photo, and recipe operations, denying access to other roles (`ADMIN`, `COUNTER_MANAGER`, `DINER`) and cross-establishment requests.
- **FR-017**: System MUST NOT expose ingredient unit costs, purchase batch details, calculated raw material costs, or selling prices anywhere in the kitchen recipes views or underlying data responses.
- **FR-018**: All user-facing UI copy, step labels, status badges, validation messages, and empty/loading/error states MUST be written in Spanish with zero emojis, adhering to the `"Porcelana & Azul Real"` visual system.

### Key Entities

- **Dish**: A menu item authored by kitchen staff belonging to a single establishment. Key attributes: unique identifier, establishment ownership, name (unique case-insensitively per establishment), description, optional dish photo reference (required prior to review submission), lifecycle status (`DRAFT`, `PENDING_REVIEW`, extensible for future `PUBLISHED` and `NEEDS_CORRECTION` states), and creation/update timestamps.
- **Recipe Ingredient**: A link between a dish and an establishment's inventory ingredient defining exact portion usage. Key attributes: parent dish reference, ingredient reference (unique per dish), and required quantity per serving (`> 0`, up to 3 decimal places, measured in the referenced ingredient's base inventory unit).
- **Dish Photo Asset**: Uploaded image file (`JPG`, `PNG`, or `WebP`, up to `5 MB`) associated with a dish profile, managed through a decoupled storage abstraction so concrete storage providers can be swapped without changing recipe workflows.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A chef can complete the full 3-step dish authoring flow (create base profile with photo, assign at least two ingredients, and submit for review) in under 2 minutes on their first attempt.
- **SC-002**: 100% of submission attempts for incomplete dishes (missing photo, missing base fields, zero ingredients, or containing a discontinued ingredient) are blocked before changing status, with specific Spanish guidance shown for every unmet requirement.
- **SC-003**: 100% of edit, withdrawal, and deletion attempts by a chef on dishes in `Pendiente de revisión` status, as well as 100% of cross-role and cross-establishment access attempts, are blocked without altering any dish or recipe data.
- **SC-004**: 100% of kitchen recipe views and responses expose zero financial/cost attributes (unit costs, purchase batches, raw material costs, or selling prices) while accurately displaying active ingredient base units and `"Sin stock"` indicators.
- **SC-005**: Chefs can locate any dish in their establishment's `"Recetas"` list by name search or status filter in under 2 seconds across both desktop and mobile viewports with full keyboard navigation.

## Assumptions

- Existing staff authentication, `CHEF` role routing to `/kitchen`, establishment context resolution (Sprint 1), and active ingredient inventory with closed base units (`g`, `kg`, `ml`, `l`, `unidad`) from Sprint 2 Module 1 (`004-ingredient-inventory-fifo`) are active and reused.
- Maximum uploaded photo file size defaults to `5 MB` for `JPG`, `PNG`, and `WebP` formats, balancing food photo clarity with fast upload/loading on mobile and desktop connections.
- Concrete photo storage persistence (decoupled behind a backend storage abstraction per Constitution Principle I) will be selected during the technical planning phase (`/speckit-plan`).
- Allergen and dietary style tags (`Chef 2.2.3`), administrator review/costing/pricing/publication (`Admin 5.1.1`–`5.2.2`), and administrator rejection with revision comments (`Admin 5.2.3`) are explicitly out of scope for this module and belong to Sprint 2 Module 3 and Sprint 5 respectively.
