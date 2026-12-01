# Research & Architectural Decisions: Staff Portal Authentication and Role-Based View Routing

**Feature**: `002-staff-access-routing` | **Date**: 2026-12-01

## 1. Staff Establishment Assignment in PostgreSQL

- **Decision**: Add Flyway migration `V2__add_staff_establishment_assignment.sql` introducing `users.establishment_id UUID NULL` with foreign key `fk_users_establishment` referencing `establishments(id)` and table check constraint `chk_users_staff_establishment` enforcing `(role = 'DINER' OR establishment_id IS NOT NULL)`. Keep `users.active_establishment_id` exclusively for `DINER` manual venue selection (`spec-001`).
- **Rationale**: Separating `users.establishment_id` (permanent employee tenant binding) from `users.active_establishment_id` (nullable, `ON DELETE SET NULL`, mutable customer preference) prevents semantic overloading and guarantees at the database constraint level that no `ADMIN`, `CHEF`, or `COUNTER_MANAGER` row can exist without an assigned establishment.
- **Alternatives considered**:
  - Reusing `users.active_establishment_id` for both Diners and Staff: rejected because `active_establishment_id` is nullable with `ON DELETE SET NULL` and can be cleared via `DELETE /api/v1/diner/active-establishment`.

## 2. Stateless JWT Claims & Mid-Session Establishment Validation

- **Decision**: Extend `JwtService` to embed `establishmentId` (nullable string claim for `DINER`, mandatory UUID string for Staff) alongside `subject` (`userId`), `email`, and `role`. Extend `AuthenticatedUser` to carry `UUID establishmentId`. In `JwtAuthenticationFilter`, validate for Staff roles (`ADMIN`, `CHEF`, `COUNTER_MANAGER`) that `user.isActive()`, `user.getDeletedAt() == null`, `user.getEstablishmentId() != null`, and the referenced `Establishment.isEnabled() == true`; if any check fails, leave the security context unauthenticated so Spring Security returns `401 UNAUTHORIZED`.
- **Rationale**: Satisfies Constitution Principle III (`role` + `establishment_id` in JWT and authoritative server-side verification) while immediately invalidating active staff sessions when an employee is suspended or their establishment is disabled mid-session (`FR-010`).
- **Alternatives considered**:
  - Trusting JWT claims alone without checking `Establishment.enabled` on protected requests: rejected because mid-session establishment deactivation would not revoke access until token expiry (`24h`).

## 3. REST API Surface & Strict 1:1 Role Authorization

- **Decision**: Expose:
  - `POST /api/v1/staff/auth/login` (public, returns `StaffAuthResponseDto` with `accessToken`, `tokenType`, `expiresAt`, and `staff` profile `{ id, email, role, establishment }`, returning uniform `401` `"Credenciales inválidas."` on unknown email, wrong password, suspended/deleted staff, disabled/missing establishment, or `DINER` role).
  - `GET /api/v1/staff/me` (protected for `ROLE_ADMIN`, `ROLE_CHEF`, `ROLE_COUNTER_MANAGER`; returns `403 FORBIDDEN` for `ROLE_DINER`).
  - Minimal role-exclusive context endpoints: `GET /api/v1/admin/context` (`hasRole("ADMIN")`), `GET /api/v1/kitchen/context` (`hasRole("CHEF")`), and `GET /api/v1/counter/context` (`hasRole("COUNTER_MANAGER")`), each returning the authenticated staff profile and establishment summary.
- **Rationale**: Having dedicated `/api/v1/admin/*`, `/api/v1/kitchen/*`, and `/api/v1/counter/*` endpoints makes 1:1 server-side `403 FORBIDDEN` enforcement directly testable across all three staff roles and Diners, and gives each protected landing shell a real server call on load/reload to detect mid-session suspension.
- **Alternatives considered**:
  - Exposing only `/api/v1/staff/login` and `/api/v1/staff/me`: rejected because cross-role `403` isolation between `ADMIN`, `CHEF`, and `COUNTER_MANAGER` would not yet be exercised on the backend.

## 4. Unified Frontend `AuthContext`, `apiClient`, & `RouteGuards`

- **Decision**: Generalize `types.ts`, `apiClient.ts`, `AuthContext.tsx`, and `RouteGuards.tsx` around a single active browser session (`auth_token` and `auth_profile` in `localStorage`) supporting both `DINER` and Staff profiles:
  - Add `/staff/auth/login` to `PUBLIC_AUTH_ENDPOINTS` in `apiClient.ts` so `401` on `/staff/login` never triggers `unauthorizedHandler`.
  - Add portal-aware `unauthorizedHandler` redirection: if the current route is a staff route (`/admin`, `/kitchen`, `/counter`, `/staff/*`), navigate to `/staff/login` with `expiredNotice`; otherwise navigate to `/login`.
  - Update `PublicOnlyRoute` (`/login`, `/register`, `/staff/login`) to redirect any authenticated user to their role-authorized home route (`/admin`, `/kitchen`, `/counter`, or `/` / `/establishments`).
  - Add `RequireStaffRole` guard: redirects unauthenticated visitors to `/staff/login` and redirects authenticated users of a different role (including `DINER`) to their own home route.
  - On `/admin`, `/kitchen`, and `/counter`, execute a TanStack Query request to the role's `/context` endpoint on mount/reload so mid-session suspension or establishment deactivation immediately triggers `401` -> `logout()` -> `/staff/login`.
- **Rationale**: Eliminates duplicate HTTP clients and token storage, prevents redirect loops between `PublicOnlyRoute` and `RequireDinerAuth`, and satisfies `FR-008`, `FR-010`, `FR-011`, and `FR-012` cleanly.
- **Alternatives considered**:
  - Separate `StaffAuthContext` with `staff_token`/`staff_profile` keys: rejected because dual concurrent sessions in the same browser conflict with `FR-008` and duplicate `apiClient` interceptor logic.

## 5. Development Seed Dataset (`DevSeedInitializer`)

- **Decision**: Update `DevSeedInitializer` (`@Profile("dev")`) to assign `chef.dev@comedor.local` (`CHEF`) and add `counter.dev@comedor.local` (`COUNTER_MANAGER`) and `admin.dev@comedor.local` (`ADMIN`), all using password `DevPass2026` and assigned to `"Comedor Central"` (`enabled = true`, `open = true`).
- **Rationale**: Ensures all three staff roles can be verified immediately in local `dev` mode against Docker Compose (`quickstart.md`) while keeping `V2` `chk_users_staff_establishment` satisfied on startup.
- **Alternatives considered**:
  - Seeding extra suspended or disabled-establishment staff accounts in `dev`: not needed in `DevSeedInitializer` since Testcontainers integration tests cover those scenarios deterministically.

## 6. Staff Portal Operational Light Aesthetic (`design-taste-frontend-v1`)

- **Decision**: Implement `StaffLoginPage` (`/staff/login`) and a shared `StaffLandingShell` powering `/admin`, `/kitchen`, and `/counter` using the Constitution Principle VI Staff Portal visual system: `#FAF9F6` / `#FFFFFF` high-readability operational light surfaces, `#18181B` primary ink, `#B45309` restrained accent, `Outfit` headings + `Plus Jakarta Sans` body (`Inter` banned), `@phosphor-icons/react` icons exclusively (zero emojis), `min-h-[100dvh]`, and **zero perpetual distracting animations** on operational views (`/kitchen`, `/counter`, `/admin`). Add a subtle link on `/login` (`"¿Eres personal del comedor? Ingresá aquí"`) and on `/staff/login` (`"¿Eres comensal? Volver al portal"`).
- **Rationale**: Adheres strictly to Constitution Principle VI and `design-taste-frontend-v1` Section 10 checklist while visually distinguishing Staff operational panels from the Diner editorial experience.
- **Alternatives considered**:
  - Reusing Diner `framer-motion` animations on `/kitchen` and `/counter`: rejected per Constitution Principle VI ("zero distracting perpetual animations in kitchen or counter views").
