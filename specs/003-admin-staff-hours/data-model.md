# Data Model: Admin Staff Management and Establishment Operating Hours

**Feature**: `003-admin-staff-hours` | **Date**: 2026-12-03

## 1. Schema Evolution (Flyway `V3__admin_staff_and_operating_hours.sql`)

Builds on `V1__init_diner_access.sql` and `V2__add_staff_establishment_assignment.sql`.

### 1.1 `establishments` (Updated Columns & Constraints)

| Column | Type | Nullable | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `NO` | Primary key |
| `name` | `VARCHAR(120)` | `NO` | Display name |
| `normalized_name` | `VARCHAR(120)` | `NO` | Normalized lowercase ASCII name for search |
| `slug` | `VARCHAR(120)` | `NO` | **NEW (`V3`)**: `uk_establishments_slug` unique URL-safe lowercase ASCII slug used as corporate email domain (`@<slug>.com`) |
| `timezone` | `VARCHAR(64)` | `NO` | **NEW (`V3`)**: Default `'America/Argentina/Buenos_Aires'`; fixed for Sprint 1 Module 3 |
| `enabled` | `BOOLEAN` | `NO` | Platform-level enablement flag |
| `open` | `BOOLEAN` | `NO` | Legacy flag preserved for constructor/in-memory unit-test compatibility; live status computed dynamically from `establishment_operating_hours` |
| `created_at` | `TIMESTAMPTZ` | `NO` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NO` | Last update timestamp |

### 1.2 `establishment_operating_hours` (New Table in `V3`)

| Column | Type | Nullable | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `NO` | Primary key |
| `establishment_id` | `UUID` | `NO` | `fk_operating_hours_establishment` referencing `establishments(id)` `ON DELETE CASCADE` |
| `day_of_week` | `VARCHAR(12)` | `NO` | `chk_operating_hours_day`: `MONDAY`, `TUESDAY`, `WEDNESDAY`, `THURSDAY`, `FRIDAY`, `SATURDAY`, `SUNDAY` |
| `is_open` | `BOOLEAN` | `NO` | Whether establishment operates on this weekday |
| `open_time` | `TIME` | `YES` | Local opening time (`NULL` when `is_open = FALSE`; required when `is_open = TRUE`) |
| `close_time` | `TIME` | `YES` | Local closing time (`NULL` when `is_open = FALSE`; required and strictly `> open_time` when `is_open = TRUE`) |
| `created_at` | `TIMESTAMPTZ` | `NO` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NO` | Last update timestamp |

#### Constraints & Indexes on `establishment_operating_hours`

- `uk_operating_hours_est_day`: `UNIQUE (establishment_id, day_of_week)`
- `chk_operating_hours_range`: `CHECK ((is_open = FALSE AND open_time IS NULL AND close_time IS NULL) OR (is_open = TRUE AND open_time IS NOT NULL AND close_time IS NOT NULL AND open_time < close_time))`
- `idx_operating_hours_establishment`: `CREATE INDEX idx_operating_hours_establishment ON establishment_operating_hours (establishment_id)`
- **JPA Property Mapping (`EstablishmentOperatingHours`)**: `establishment_id` -> `establishmentId`, `day_of_week` -> `dayOfWeek`, `is_open` -> `open` (`isOpen()` / `setOpen(boolean)`), `open_time` -> `openTime`, `close_time` -> `closeTime`.

### 1.3 `users` (Updated Columns & Constraints in `V3`)

| Column | Type | Nullable | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `NO` | Primary key |
| `email` | `VARCHAR(254)` | `NO` | `uk_users_email` unique login email across all roles (corporate email for Staff; personal email for `DINER`) |
| `first_name` | `VARCHAR(80)` | `YES` | **NEW (`V3`)**: Staff first name (`nombre`); required non-blank for Staff |
| `last_name` | `VARCHAR(80)` | `YES` | **NEW (`V3`)**: Staff last name (`apellido`); required non-blank for Staff |
| `contact_email` | `VARCHAR(254)` | `YES` | **NEW (`V3`)**: Staff personal notification email (`email personal`), normalized lowercase, kept separate from `email` so employee can register as `DINER` |
| `password_hash` | `VARCHAR(100)` | `NO` | BCrypt hash (strength 10) |
| `role` | `VARCHAR(30)` | `NO` | `DINER`, `CHEF`, `COUNTER_MANAGER`, `ADMIN` |
| `active` | `BOOLEAN` | `NO` | Default `TRUE` |
| `deleted_at` | `TIMESTAMPTZ` | `YES` | Soft-deletion timestamp |
| `active_establishment_id` | `UUID` | `YES` | Used exclusively by `DINER` |
| `establishment_id` | `UUID` | `YES` | Mandatory for Staff (`ADMIN`, `CHEF`, `COUNTER_MANAGER`) |
| `created_at` | `TIMESTAMPTZ` | `NO` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NO` | Last update timestamp |

#### New Index & Constraint in `V3` on `users`

- `uk_users_staff_contact_email`: `CREATE UNIQUE INDEX uk_users_staff_contact_email ON users (contact_email) WHERE contact_email IS NOT NULL`
- `chk_users_staff_profile`: `CHECK (role = 'DINER' OR (first_name IS NOT NULL AND last_name IS NOT NULL AND contact_email IS NOT NULL))` (applied after backfilling any existing dev/seeded staff rows in `V3`!).

## 2. Backfill & Development Seed Dataset (`V3` & `DevSeedInitializer`)

### Existing Pre-Migration Establishments (`V3` Backfill)

- Establishments with `open = TRUE` (such as `"Comedor Central"` and `"Comedor Unión"`): receive 7 rows (`MONDAY`–`SUNDAY`) with `is_open = TRUE`, `open_time = '00:00:00'`, `close_time = '23:59:59'`, `timezone = 'America/Argentina/Buenos_Aires'`.
- Establishments with `open = FALSE` (such as `"Comedor Norte"`): receive 7 rows (`MONDAY`–`SUNDAY`) with `is_open = FALSE`, `open_time = NULL`, `close_time = NULL`, `timezone = 'America/Argentina/Buenos_Aires'`.

### Development Staff Seeds (`DevSeedInitializer`, `@Profile("dev")`)

| Email (Login) | First / Last Name | Contact Email | Role | Establishment |
| :--- | :--- | :--- | :--- | :--- |
| `admin.dev@comedor.local` | `Lucía` / `Fernández` | `lucia.fernandez.personal@dev.local` | `ADMIN` | `Comedor Central` (linked admin, 24/7 initial schedule) |
| `chef.dev@comedor.local` | `Carlos` / `Gómez` | `carlos.gomez.personal@dev.local` | `CHEF` | `Comedor Central` |
| `counter.dev@comedor.local` | `Ana` / `López` | `ana.lopez.personal@dev.local` | `COUNTER_MANAGER` | `Comedor Central` |

*(Unlinked enabled establishments `"Comedor Unión"` [always open] and `"Comedor Norte"` [always closed] remain without linked staff in `dev`, preserving their distinct Diner catalog states.)*

## 3. Domain Rules & State Transitions

1. **Dynamic Open/Closed Evaluation**:
   - Inputs: `Establishment`, `List<EstablishmentOperatingHours>`, `Clock`.
   - If `!establishment.isEnabled()` -> `false`.
   - Convert `clock.instant()` to `ZoneId.of(establishment.getTimezone())`.
   - Find entry for `currentZoned.getDayOfWeek()`.
   - If schedule rows do not exist in memory (e.g., isolated unit test constructing `Establishment` directly) -> fallback to `establishment.isOpen()`.
   - Otherwise, if `!day.isOpen()` -> `false`; if `openTime.equals(LocalTime.MIDNIGHT) && closeTime.equals(LocalTime.of(23, 59, 59))` -> `true`; else `!nowTime.isBefore(openTime) && nowTime.isBefore(closeTime)`.
2. **Corporate Email Generation**:
   - Input: `firstName`, `lastName`, `establishment.slug`.
   - Extract first whitespace-delimited token of trimmed `firstName` and `lastName`, strip diacritics via `Normalizer.Form.NFD`, lowercase, keep `[a-z0-9]` (`fallback`: `"staff"` / `"user"` if empty).
   - Base candidate: `<firstToken>.<lastToken>@<slug>.com`.
   - While `userRepository.existsByEmail(candidate)` is `true`, try `<firstToken>.<lastToken><n>@<slug>.com` (`n = 2, 3, ...`).
3. **Last-Admin Protection Invariant**:
   - When updating staff member `U` in establishment `E` from `U.role == ADMIN` to `newRole != ADMIN`:
   - Lock establishment `E` (or count active `ADMIN` users under transaction) and verify `countActiveAdmins(E) > 1`.
   - If `countActiveAdmins(E) <= 1`, abort with `409 CONFLICT` (`LAST_ADMIN_REQUIRED`).
