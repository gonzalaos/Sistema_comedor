# Data Model: Diner Access and Establishment Selection

**Feature**: `001-diner-access-establishment`
**Date**: 2026-11-29
**Persistence Engine**: PostgreSQL 16 + Flyway SQL Migrations
(`ddl-auto=validate`)

## Overview

Feature `001` introduces the foundational relational schema shared across future
sprints: `establishments` and `users`. Both tables reside in the initial
Flyway migration (`V1__init_diner_access.sql`) and follow soft-lifecycle and
normalization invariants required by the Constitution and Spec.

## Entities & Relational Schema

### 1. `establishments`

Represents a dining venue registered on the platform.

<!-- markdownlint-disable MD013 -->

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | Stable unique venue identifier |
| `name` | `VARCHAR(120)` | `NOT NULL` | Display name shown in UI (e.g., `"Comedor Unión"`) |
| `normalized_name` | `VARCHAR(120)` | `NOT NULL` | Trimmed, NFD-accent-folded, lowercase name |
| `enabled` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Platform visibility (`false` = deactivated) |
| `open` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Operational `"Abierto"` (`true`) / `"Cerrado"` (`false`) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | UTC creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | UTC last-update timestamp |

<!-- markdownlint-enable MD013 -->

- **Indexes**:
  - `idx_establishments_enabled_name` on `(enabled, normalized_name)` for
    fast filtered listing of enabled venues.
- **Validation & Invariants**:
  - `name` MUST be non-blank and trimmed (`1..120` chars).
  - `normalized_name` MUST be synchronized whenever `name` is set/updated via
    Java `TextNormalizer.normalizeForSearch(name)`.
  - Only rows with `enabled = true` are exposed to Diner search and selection.
  - Rows with `enabled = true` and `open = false` remain searchable and
    selectable, rendering with `"Cerrado"`.
  - Temporary Sprint 1 bridge: `open` holds base operational availability until
    Admin story `2.1.1` connects opening/closing schedules.

---

### 2. `users`

Represents any authenticated platform account (`DINER`, `CHEF`,
`COUNTER_MANAGER`, `ADMIN`), scoped in `001` to creating and authenticating
`DINER` accounts while enforcing global email uniqueness across all roles.

<!-- markdownlint-disable MD013 -->

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | Stable unique user identifier |
| `email` | `VARCHAR(254)` | `NOT NULL, UNIQUE` | Trimmed, lowercase normalized email |
| `password_hash` | `VARCHAR(100)` | `NOT NULL` | BCrypt hash (never plaintext) |
| `role` | `VARCHAR(30)` | `NOT NULL` | Enum: `DINER`, `CHEF`, `COUNTER_MANAGER`, `ADMIN` |
| `active` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Account status (`false` = suspended) |
| `deleted_at` | `TIMESTAMPTZ` | `NULL` | Soft-delete timestamp for future staff offboarding |
| `active_establishment_id` | `UUID` | `NULL, FK -> establishments(id) ON DELETE SET NULL` | Diner's server-saved active venue |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | UTC creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | UTC last-update timestamp |

<!-- markdownlint-enable MD013 -->

- **Constraints & Indexes**:
  - `uk_users_email` unique constraint on `email` guaranteeing global
    case-insensitive uniqueness after normalization.
  - `chk_users_role` check constraint restricting `role` to
    `('DINER', 'CHEF', 'COUNTER_MANAGER', 'ADMIN')`.
  - `fk_users_active_establishment` foreign key to `establishments(id)`.
- **Validation & Invariants**:
  - `email` MUST be trimmed, lowercased (`Locale.ROOT`), syntactically valid,
    and `<= 254` chars before lookup or persistence.
  - Raw registration password MUST be `8..72` UTF-8 bytes, contain `>= 1`
    letter (`Character.isLetter`), `>= 1` digit (`Character.isDigit`), and match
    `confirmPassword` on registration.
  - Accounts created via Diner Portal registration ALWAYS receive
    `role = DINER`, `active = true`, `deleted_at = NULL`, and
    `active_establishment_id = NULL`.
  - Only accounts with `role = DINER`, `active = true`, and `deleted_at IS NULL`
    may sign in or hold valid tokens on Diner Portal endpoints.

## Relationships & Lifecycle Transitions

- `users.active_establishment_id` `* -> 0..1` `establishments.id`:
  - **Initial state on registration**: `NULL` (routes diner to
    `/establishments`).
  - **Valid selection**: updated to an establishment ID where `enabled = true`
    (regardless of `open = true` or `false`).
  - **Stale deactivated venue recovery (`FR-015`)**: if a user's
    `active_establishment_id` references an establishment whose `enabled` flag
    changed to `false`, the backend resets `active_establishment_id = NULL`,
    persists the update, and returns `activeEstablishment: null` plus
    `staleEstablishmentCleared: true` so the client notifies the diner in
    Spanish and routes to `/establishments`.
  - **Explicit sign-out from `/establishments` (`FR-017`)**: clicking
    `"Cerrar sesión"` while on `/establishments` invokes
    `DELETE /api/v1/diner/active-establishment`, which atomically resets
    `users.active_establishment_id = NULL` (`204 No Content`, idempotent) so
    that subsequent sign-ins start without a pre-selected venue. Signing out
    from `/` leaves `active_establishment_id` intact.

## Dev Seed Dataset (`@Profile("dev")` only)

Loaded only when `dev` Spring profile is active and `establishments` is empty:

1. `"Comedor Central"` (`enabled = true`, `open = true`)
2. `"Comedor Norte"` (`enabled = true`, `open = false`)
3. `"Comedor Unión"` (`enabled = true`, `open = true`) — exercises accent
   folding (`union`)
4. `"Comedor Suspendido"` (`enabled = false`, `open = false`) — verifies
   deactivated venues are excluded

When `dev` profile is active and `users` is empty, also seed one non-production
sample Staff account (`chef.dev@comedor.local`, `role = CHEF`, `active = true`)
strictly for manual Diner Portal cross-role rejection checks (never loaded in
Testcontainers or production).
