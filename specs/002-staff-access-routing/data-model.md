# Data Model: Staff Portal Authentication and Role-Based View Routing

**Feature**: `002-staff-access-routing` | **Date**: 2026-12-01

## 1. Schema Evolution (Flyway `V2__add_staff_establishment_assignment.sql`)

Builds on `V1__init_diner_access.sql` (`establishments` and `users` tables) without breaking existing `DINER` rows.

### `users` (Updated Columns & Constraints)

| Column | Type | Nullable | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `NO` | Primary key |
| `email` | `VARCHAR(254)` | `NO` | `uk_users_email` unique normalized lowercase email across all roles |
| `password_hash` | `VARCHAR(100)` | `NO` | BCrypt hash (strength 10) |
| `role` | `VARCHAR(30)` | `NO` | `chk_users_role`: `DINER`, `CHEF`, `COUNTER_MANAGER`, `ADMIN` |
| `active` | `BOOLEAN` | `NO` | Default `TRUE`; `FALSE` blocks sign-in and invalidates active JWTs |
| `deleted_at` | `TIMESTAMPTZ` | `YES` | Soft-deletion timestamp; non-null blocks sign-in and active JWTs |
| `active_establishment_id` | `UUID` | `YES` | `fk_users_active_establishment` (`ON DELETE SET NULL`); used **exclusively** by `DINER` |
| `establishment_id` | `UUID` | `YES` | **NEW (`V2`)**: `fk_users_establishment` referencing `establishments(id)`; mandatory for Staff (`ADMIN`, `CHEF`, `COUNTER_MANAGER`) |
| `created_at` | `TIMESTAMPTZ` | `NO` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NO` | Last update timestamp |

#### New Constraints in `V2`

- `fk_users_establishment`: `FOREIGN KEY (establishment_id) REFERENCES establishments (id)`
- `chk_users_staff_establishment`: `CHECK (role = 'DINER' OR establishment_id IS NOT NULL)`
- `idx_users_establishment_role`: `CREATE INDEX idx_users_establishment_role ON users (establishment_id, role)`

## 2. JPA Entity & Validation Rules

### `User` (`com.comedor.auth.model.User`)

- Add `@Column(name = "establishment_id") private UUID establishmentId;` with getter/setter.
- Invariant:
  - For `role == DINER`: `establishmentId` is `null`; `activeEstablishmentId` may hold the diner's selected venue.
  - For `role in {ADMIN, CHEF, COUNTER_MANAGER}`: `establishmentId` MUST be non-null and reference an existing `Establishment` with `enabled = true` during login and every protected request; `activeEstablishmentId` remains `null`.

### `AuthenticatedUser` (`com.comedor.shared.security.AuthenticatedUser`)

- Record fields: `(UUID userId, String email, UserRole role, UUID establishmentId)`.
- `establishmentId` is `null` for `DINER` principals and non-null for Staff principals (`ADMIN`, `CHEF`, `COUNTER_MANAGER`).

## 3. Session Lifecycle & State Transitions

1. **Staff Sign-In (`POST /api/v1/staff/auth/login`)**:
   - Normalize `email` (`trim` + `lowercase`).
   - Look up `User` by normalized email.
   - Verify:
     - `user` exists
     - `user.role` is one of `ADMIN`, `CHEF`, `COUNTER_MANAGER` (reject `DINER`)
     - `user.active == true` and `user.deletedAt == null`
     - `user.establishmentId != null` and `Establishment(user.establishmentId).enabled == true`
     - `passwordEncoder.matches(rawPassword, user.passwordHash)` is `true`
   - Failure on **any** of the above returns `401 UNAUTHORIZED` (`"Credenciales inválidas."`).
   - Success issues HS256 JWT containing `sub = userId`, `email`, `role`, `establishmentId`.
2. **Protected Request / Reload Verification (`JwtAuthenticationFilter`)**:
   - Extract `userId` from valid JWT.
   - Load `User` from database; verify `user.active == true` and `user.deletedAt == null`.
   - If `user.role != DINER`, also verify `user.establishmentId != null` and `Establishment(user.establishmentId).enabled == true`.
   - If any check fails, do not populate `SecurityContextHolder`; Spring Security entry point returns `401 UNAUTHORIZED`.

## 4. Development Seed Dataset (`DevSeedInitializer`, `@Profile("dev")`)

| Email | Role | Password | Assigned Establishment | Enabled / Open |
| :--- | :--- | :--- | :--- | :--- |
| `admin.dev@comedor.local` | `ADMIN` | `DevPass2026` | `"Comedor Central"` | `true` / `true` |
| `chef.dev@comedor.local` | `CHEF` | `DevPass2026` | `"Comedor Central"` | `true` / `true` |
| `counter.dev@comedor.local` | `COUNTER_MANAGER` | `DevPass2026` | `"Comedor Central"` | `true` / `true` |
