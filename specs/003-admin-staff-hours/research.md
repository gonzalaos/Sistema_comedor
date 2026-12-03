# Research & Architectural Decisions: Admin Staff Management & Establishment Operating Hours

**Feature**: `003-admin-staff-hours` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

## 1. Schema Evolution & Backward Compatibility (Flyway `V3`)

- **Decision**: Add Flyway migration `V3__admin_staff_and_operating_hours.sql` extending `establishments` (`slug`, `timezone`), creating `establishment_operating_hours` (`MONDAY`–`SUNDAY`), and extending `users` (`first_name`, `last_name`, `contact_email`). Backfill pre-existing `establishments` rows preserving their prior `open` boolean (`open = TRUE` -> 7 open days `00:00:00`–`23:59:59`; `open = FALSE` -> 7 closed days), and backfill pre-existing staff rows in `users` with readable display names and distinct `contact_email` values.
- **Rationale**:
  - Existing Feature 001 and Feature 002 unit tests instantiate `new Establishment(id, name, normalizedName, enabled, open)` directly in memory without database schedule rows, and `DevSeedInitializer` creates `"Comedor Central"` (`open=true`, linked to `admin.dev@comedor.local`), `"Comedor Unión"` (`open=true`, no staff), `"Comedor Norte"` (`open=false`, no staff), and `"Comedor Suspendido"` (`enabled=false`).
  - Preserving the `Establishment` constructor/field for in-memory unit-test fallback while computing live status from `establishment_operating_hours` whenever schedule rows exist (always true in persisted DB/Testcontainers/prod) ensures zero regression in Features 001–002.
- **Alternatives Considered**:
  - Dropping `establishments.open` immediately in `V3` and breaking existing constructor signatures across 7+ test classes (rejected as unnecessary churn).
  - Initializing all venues as closed until configured (rejected during `/speckit-clarify` because it would break Diner venue selection defaults).

## 2. Deterministic Operating Hours & Fixed Regional Timezone

- **Decision**: Fix each establishment's `timezone` to `'America/Argentina/Buenos_Aires'` (not editable in `/admin` for Sprint 1 Module 3) and inject a `java.time.Clock` Spring bean into `EstablishmentScheduleService` to evaluate live `open` status deterministically.
- **Rationale**:
  - Evaluating `ZonedDateTime.now(clock).withZoneSameInstant(ZoneId.of(timezone))` makes boundary testing (`now == openTime`, `now == closeTime`, midnight/24-7 edge, closed weekday) 100% deterministic in JUnit 5 and MockMvc without relying on wall-clock time.
  - Rule: `!establishment.isEnabled()` -> `false`; if `isOpen == false` for the current `DayOfWeek` -> `false`; if `openTime.equals(LocalTime.MIDNIGHT) && closeTime.equals(LocalTime.of(23, 59, 59))` -> `true` (represents 24/7 without a 1-second closed gap at `23:59:59`); otherwise `!currentTime.isBefore(openTime) && currentTime.isBefore(closeTime)` (`openTime` inclusive, `closeTime` exclusive).
- **Alternatives Considered**:
  - Supporting per-establishment user-editable timezone dropdowns in Sprint 1 (deferred per `/speckit-clarify`).
  - Storing multiple shifts per day (deferred; one range per day `MONDAY`–`SUNDAY` satisfies `Administrador 2.1.1`).

## 3. Corporate Login Email Generation & Personal Contact Email Isolation

- **Decision**: Keep `users.email` exclusively as the unique login identifier and add `users.contact_email` (nullable for `DINER`, required and unique across staff accounts via partial unique index `uk_users_staff_contact_email`) for onboarding notifications and future staff password recovery. Generate corporate login emails from `<firstWord(firstName)>.<firstWord(lastName)>@<establishmentSlug>.com`, appending numeric suffixes (`2`, `3`, ...) on collisions.
- **Rationale**:
  - Keeping `contact_email` separate from `users.email` guarantees that an employee onboarded with `ana.lopez@gmail.com` can still register in the Diner Portal (`/register`) with `ana.lopez@gmail.com`, while preventing duplicate employee onboarding with the same personal email.
  - Normalization strips diacritics (`Normalizer.Form.NFD` + `\p{M}`), lowercases in `Locale.ROOT`, extracts the first whitespace-separated token from `firstName` and `lastName`, strips non-`[a-z0-9]`, and falls back to `"staff"` / `"user"` if empty.
- **Alternatives Considered**:
  - Using `contact_email` directly as `users.email` (rejected because `uk_users_email` would block employees from also registering as Diners).
  - Joining all words of compound names (`maria.jose.perez.garcia@...`, rejected in `/speckit-clarify` in favor of first word + first word).

## 4. Decoupled Email Delivery (`EmailSender` Port + Spring Mail + Mailpit)

- **Decision**: Add `spring-boot-starter-mail` to `backend/pom.xml`, define an explicit `EmailSender` port interface (`com.comedor.shared.email.EmailSender`), implement `SmtpEmailSender` targeting Mailpit (`localhost:1025`) in `dev` (`application-dev.yml`), and provide a non-network logging fallback when mail sending is disabled or in automated tests (`@MockitoBean` / test stub). Execute email dispatch outside rollback failure propagation: catch mail exceptions in `AdminStaffService` after persisting the `User`, log the error, and return `emailSent = false` with a Spanish warning alongside the one-time generated corporate email and temporary password in the HTTP response DTO.
- **Rationale**:
  - Satisfies Constitution Principle I (decoupled external adapters) and `/speckit-clarify` Q4 (no persistent retry queue in Sprint 1 because the Admin immediately sees the one-time credentials on screen and can copy/share them manually).
  - Reuses the existing `mailpit` container already declared in `docker-compose.yml` (`1025` SMTP / `8025` UI).
- **Alternatives Considered**:
  - Rolling back user creation if SMTP fails (rejected because local/dev or transient SMTP issues would block staff provisioning).
  - Adding an outbox retry table in Sprint 1 (deferred to Sprint 4 payment-receipt dispatch per `/speckit-clarify` Q4).

## 5. Last-Admin Protection & Lightweight Mid-Session Role Synchronization

- **Decision**:
  - **Backend**: `AdminStaffService.updateStaffRole(...)` runs inside `@Transactional`, verifies the target user is an active staff member of the caller's `establishmentId`, and if changing from `ADMIN` to `CHEF` or `COUNTER_MANAGER`, counts active `ADMIN` users in that establishment (using a deterministic repository query/lock on the establishment row to prevent concurrent last-admin demotion races) and throws `409 CONFLICT` (`LAST_ADMIN_REQUIRED`) if `<= 1`.
  - **Frontend Role Sync**: Because WebSocket/STOMP starts in Sprints 3–4, synchronize active staff sessions cleanly via:
    1. Immediate profile update in `AuthContext` when an `ADMIN` with peer admins demotes themselves, triggering automatic redirect to `/kitchen` or `/counter`.
    2. Intercepting `403 FORBIDDEN` responses in `apiClient.ts` on authenticated staff endpoints (excluding `/staff/auth/login`), triggering `AuthContext` to re-fetch `GET /api/v1/staff/me`; if `role` changed on the server, `AuthContext` updates `sessionUser` and `RouteGuards` redirects to the new authorized route.
    3. Window `focus` revalidation (throttled, only for authenticated Staff) calling `GET /api/v1/staff/me` so idle tabs pick up role updates immediately when the employee returns to the window.
- **Rationale**:
  - `JwtAuthenticationFilter` already reloads `User` from the database on every request and reads `user.getRole()` authoritatively, so backend RBAC enforcement is already instantaneous.
  - Combining `403` interception + `focus` revalidation + reload check achieves seamless mid-session view synchronization without premature STOMP infrastructure.
- **Alternatives Considered**:
  - Adding `spring-boot-starter-websocket` and STOMP security in Sprint 1 (deferred to Sprints 3–4 per `/grill-me`).
  - Forcing logout (`401`) on role change (rejected in `/grill-me` in favor of seamless role synchronization).

## 6. Frontend `/admin` Surface Design (`impeccable` — Navegación Lateral + Matriz Operativa)

- **Decision**: Build `frontend/src/admin/AdminWorkspacePage.tsx` (replacing `StaffLandingShell` for `/admin` only; `StaffLandingShell` remains intact for `/kitchen` and `/counter`) following the confirmed surface brief [frontend-src-admin-adminworkspacepage-tsx.md](../../.impeccable/surfaces/frontend-src-admin-adminworkspacepage-tsx.md) locked via `impeccable shape` / `concept-seed` (`seed:3fc60649a1b3f193`).
- **Rationale**:
  - Persistent left sidebar rail (`260px` on desktop, collapsing cleanly to a top navigation strip on mobile) separates **Personal y roles** and **Días y horarios** while reserving clean, clearly labeled upcoming slots for Sprint 2–5 modules (`Inventario`, `Revisión de menú`, `Reportes`) without cramping tabs or overloading a single scroll.
  - Uses **Porcelana & Azul Real** tokens (`DESIGN.md`), shared `frontend/src/components/ui/` primitives, `@phosphor-icons/react` (zero emojis), `DM Sans` + `IBM Plex Mono` (`tabular-nums`), inline progressive disclosure for onboarding and one-time credential reveal (avoiding unnecessary modals per `mode-operate.md`), and closes with `craft-floor.md`, `impeccable detect`, `critique`, `audit`, and `polish`.
