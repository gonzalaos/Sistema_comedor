---

description: "Autonomous milestone TDD task list for feature 002"
---

# Tasks: Staff Portal Authentication and Role-Based View Routing

**Input**: Design documents from `/specs/002-staff-access-routing/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`,
`contracts/api-v1.md`, `contracts/frontend-routes.md`, `quickstart.md`,
`checklists/review.md`, `.specify/memory/constitution.md`

**Tests**: Mandatory strict Test-First (TDD) per Constitution Principle II.
Every behavioral unit MUST follow Red (test file) -> Green (production file).

**Organization & Milestone Workflow (Constitution Principle VII)**:

- No monorepo bootstrap Setup phase is needed (`backend/` and `frontend/`
  already exist from Feature 001). Execution begins with **Foundational**
  prerequisites, followed by User Stories (`US1`–`US4`) in 1:1 parity with
  `spec.md`, and finishes with **Polish & Cross-Cutting Verification**.
- **Autonomous Milestone Execution**: Tasks execute strictly sequentially
  without `[P]` markers, adhering to strict TDD and producing 1:1 atomic Git
  commits referencing the corresponding phase GitHub Issue.
- Execution pauses at milestone checkpoints for human review with a consolidated
  report in Spanish before advancing to the next phase.

## Format: `[ID] [Story?] Description with exact file path`

- **[Story]**: Included ONLY in User Story phases (`[US1]`, `[US2]`, `[US3]`,
  `[US4]`). Omitted in Foundational and Polish phases.
- **Exact File Path**: Every task identifies one concrete file path under
  `backend/` or `frontend/`.

---

## Phase 1: Foundational (Blocking Prerequisites)

**Purpose**: Extend PostgreSQL schema (`V2` Flyway migration), `User` entity,
`DevSeedInitializer`, stateless JWT (`establishmentId` claim + active
establishment check), `SecurityConfig` RBAC rules, and unified frontend session
and route guard core required before any Staff User Story.

**CRITICAL**: All Phase 1 tasks MUST complete sequentially before Phase 2.

### Database Schema, Domain Model & Dev Seed

- [X] T001 Create Flyway PostgreSQL migration defining `users.establishment_id`
  (`fk_users_establishment`, `chk_users_staff_establishment`,
  `idx_users_establishment_role`) per `data-model.md` (`User.establishmentId`,
  `User.role`, `User.activeEstablishmentId`) in
  `backend/src/main/resources/db/migration/V2__add_staff_establishment_assignment.sql`
- [X] T002 Add `User.establishmentId` field and accessors per `data-model.md` in
  `backend/src/main/java/com/comedor/auth/model/User.java`
- [X] T003 Update `@Profile("dev")` `DevSeedInitializer` to assign
  `chef.dev@comedor.local` (`CHEF`) and seed `admin.dev@comedor.local`
  (`ADMIN`) and `counter.dev@comedor.local` (`COUNTER_MANAGER`) on
  `"Comedor Central"` per `data-model.md` (`User.establishmentId`, `User.role`,
  `User.email`) in
  `backend/src/main/java/com/comedor/establishment/config/DevSeedInitializer.java`

### Backend Security & RBAC Infrastructure (Strict TDD)

- [X] T004 Add `establishmentId` field to `AuthenticatedUser` principal record
  per `data-model.md` (`AuthenticatedUser.establishmentId`) in
  `backend/src/main/java/com/comedor/shared/security/AuthenticatedUser.java`
- [X] T005 Update `JwtServiceTest` to verify `establishmentId` claim signing and
  extraction (nullable for `DINER`, mandatory UUID for Staff) in
  `backend/src/test/java/com/comedor/shared/security/JwtServiceTest.java`
- [X] T006 Update `JwtService` to embed and extract `establishmentId` claim per
  `data-model.md` (`AuthenticatedUser.establishmentId`) satisfying `T005` in
  `backend/src/main/java/com/comedor/shared/security/JwtService.java`
- [X] T007 Update `JwtAuthenticationFilterTest` to verify Staff token acceptance
  when `User.active`, `User.deletedAt`, `User.establishmentId`, and
  `Establishment.enabled` are valid, and rejection (`401`) when Staff
  `establishmentId` is null or assigned `Establishment.enabled = false` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/test/java/com/comedor/shared/security/JwtAuthenticationFilterTest.java`
- [X] T008 Update `JwtAuthenticationFilter` to populate
  `AuthenticatedUser.establishmentId` and reject Staff requests if
  `User.establishmentId` is null or `Establishment.enabled` is false per
  `data-model.md` (`User.active`, `User.deletedAt`, `User.establishmentId`,
  `Establishment.enabled`) satisfying `T007` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/main/java/com/comedor/shared/security/JwtAuthenticationFilter.java`
- [X] T009 Update `SecurityConfig` to permit `POST /api/v1/staff/auth/login`
  and enforce `ROLE_ADMIN` on `/api/v1/admin/**`, `ROLE_CHEF` on
  `/api/v1/kitchen/**`, `ROLE_COUNTER_MANAGER` on `/api/v1/counter/**`, and
  Staff-only roles on `/api/v1/staff/**` while keeping Diner routes
  `ROLE_DINER` in
  `backend/src/main/java/com/comedor/shared/security/SecurityConfig.java`

### Shared Frontend Session & Loop-Free Guards (Strict TDD)

- [X] T010 Update TypeScript API types (`StaffProfile`, `StaffAuthResponse`,
  `AuthUserProfile`) per `contracts/api-v1.md` and `contracts/frontend-routes.md`
  in `frontend/src/api/types.ts`
- [X] T011 Update `apiClient.test.ts` to verify `/staff/auth/login` `401`
  responses do not trigger `unauthorizedHandler` in
  `frontend/src/api/apiClient.test.ts`
- [X] T012 Add `/staff/auth/login` to `PUBLIC_AUTH_ENDPOINTS` in
  `frontend/src/api/apiClient.ts` satisfying `T011`
- [X] T013 Update `AuthContext.test.tsx` to verify unified `sessionUser`
  hydration for both `DINER` and Staff profiles, `getHomeRouteForUser` role
  mapping, and portal-aware `expiredNotice` handling in
  `frontend/src/auth/AuthContext.test.tsx`
- [X] T014 Generalize `AuthContext` and `useAuth` (`sessionUser`,
  `getHomeRouteForUser`, backward-compatible `diner` helper) satisfying `T013`
  in `frontend/src/auth/AuthContext.tsx`
- [X] T015 Update `RouteGuards.test.tsx` to verify loop-free `PublicOnlyRoute`
  for authenticated Staff (`ADMIN` -> `/admin`, `CHEF` -> `/kitchen`,
  `COUNTER_MANAGER` -> `/counter`), `RequireStaffRole` unauthenticated redirect
  to `/staff/login`, cross-role redirect to own home route, and Staff rejection
  from `RequireDinerAuth` in `frontend/src/routes/RouteGuards.test.tsx`
- [X] T016 Update `RouteGuards` (`PublicOnlyRoute`, `RequireDinerAuth`,
  `RequireStaffRole`) satisfying `T015` in
  `frontend/src/routes/RouteGuards.tsx`

**Checkpoint**: Database `V2` schema, JWT `establishmentId` enforcement,
`SecurityConfig` RBAC, and unified frontend `AuthContext` + `RouteGuards` ready
— User Story 1 can begin.

---

## Phase 2: User Story 1 - Administrator Sign-In and Admin Panel Redirection (Priority: P1) 🎯 MVP

**Goal**: Enable active Administrators assigned to an enabled establishment to
sign in on `/staff/login`, issue a stateless Staff session carrying role +
`establishmentId`, authorize `GET /api/v1/staff/me` and
`GET /api/v1/admin/context`, and land on `/admin` showing identity,
`"Administrador"`, establishment name, `"Cerrar sesión"`, and admin placeholder.

**Independent Test**: Submit valid `ADMIN` credentials, invalid credentials,
malformed email/blank password, suspended `ADMIN`, and `ADMIN` with disabled
establishment on `/staff/login`; verify `/admin` landing shell and `403` denial
for non-`ADMIN` tokens on `/api/v1/admin/context`.

### Backend TDD (`US1`)

- [X] T017 [US1] Create `StaffLoginRequest` DTO (`email`, `password`) per
  `contracts/api-v1.md` in
  `backend/src/main/java/com/comedor/auth/dto/StaffLoginRequest.java`
- [X] T018 [US1] Create `StaffProfileDto` DTO (`id`, `email`, `role`,
  `establishment`) per `contracts/api-v1.md` in
  `backend/src/main/java/com/comedor/auth/dto/StaffProfileDto.java`
- [X] T019 [US1] Create `StaffAuthResponseDto` DTO (`accessToken`, `tokenType`,
  `expiresAt`, `staff`) per `contracts/api-v1.md` in
  `backend/src/main/java/com/comedor/auth/dto/StaffAuthResponseDto.java`
- [X] T020 [US1] Write unit tests for `StaffAuthService` (normalized email
  lookup, active Staff login with enabled establishment, uniform `401` for
  unknown email, wrong password, `User.active = false`, `User.deletedAt != null`,
  `User.establishmentId = null`, `Establishment.enabled = false`, and `DINER`
  role; plus `getCurrentStaff` profile loading) in
  `backend/src/test/java/com/comedor/auth/service/StaffAuthServiceTest.java`
- [X] T021 [US1] Implement `StaffAuthService` enforcing `data-model.md`
  (`User.email`, `User.passwordHash`, `User.role`, `User.active`,
  `User.deletedAt`, `User.establishmentId`, `Establishment.enabled`) satisfying
  `T020` in `backend/src/main/java/com/comedor/auth/service/StaffAuthService.java`
- [X] T022 [US1] Write `MockMvc` + Testcontainers integration tests for
  `POST /api/v1/staff/auth/login` (`200` for `ADMIN`/`CHEF`/`COUNTER_MANAGER`,
  `400` malformed email / blank password without complexity rules, uniform `401`
  `"Credenciales inválidas."` for bad password, unknown email, suspended staff,
  disabled establishment, and `DINER`) per `contracts/api-v1.md` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/test/java/com/comedor/auth/controller/StaffAuthIntegrationTest.java`
- [X] T023 [US1] Implement `StaffAuthController` exposing
  `POST /api/v1/staff/auth/login` satisfying `T022` in
  `backend/src/main/java/com/comedor/auth/controller/StaffAuthController.java`
- [X] T024 [US1] Write `MockMvc` + Testcontainers integration tests for
  `GET /api/v1/staff/me` and `GET /api/v1/admin/context` (`200` for `ADMIN`,
  `401` unauthenticated/expired, `403` for `CHEF`, `COUNTER_MANAGER`, and
  `DINER` on `/admin/context`, `403` for `DINER` on `/staff/me`) per
  `contracts/api-v1.md` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/test/java/com/comedor/auth/controller/StaffRbacIntegrationTest.java`
- [X] T025 [US1] Implement `StaffContextController` exposing
  `GET /api/v1/staff/me` and `GET /api/v1/admin/context` satisfying `T024` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/main/java/com/comedor/auth/controller/StaffContextController.java`

### Frontend TDD (`US1`)

- [X] T026 [US1] Write Vitest + RTL tests for `StaffLoginPage` (inline Spanish
  email/password validation without complexity rules, `type="button"` password
  toggle with `aria-label`, uniform `401` `"Credenciales inválidas."` banner
  without expired notice, `5xx`/network error preserving email, expired-session
  notice banner, role-based redirect to `/admin`, and subtle link to `/login`)
  per `contracts/frontend-routes.md` in
  `frontend/src/auth/StaffLoginPage.test.tsx`
- [X] T027 [US1] Implement `StaffLoginPage` (`design-taste-frontend-v1`
  operational light aesthetic, `@phosphor-icons/react`, zero emojis) satisfying
  `T026` in `frontend/src/auth/StaffLoginPage.tsx`
- [X] T028 [US1] Write Vitest + RTL tests for `StaffLandingShell` (loading
  skeleton while fetching `/api/v1/admin/context`, `5xx`/network error +
  `"Reintentar"`, `"Administrador"` role badge, email, establishment name +
  status badge, `"Cerrar sesión"` redirecting to `/staff/login`, Spanish Admin
  placeholder, zero perpetual animations) per `contracts/frontend-routes.md` in
  `frontend/src/staff/StaffLandingShell.test.tsx`
- [X] T029 [US1] Implement `StaffLandingShell` satisfying `T028` in
  `frontend/src/staff/StaffLandingShell.tsx`
- [X] T030 [US1] Update `frontend/src/App.tsx` to wire `/staff/login`
  (`PublicOnlyRoute`) and `/admin` (`RequireStaffRole` for `ADMIN`)

**Checkpoint**: User Story 1 (`Administrador 1.1.1`) MVP is complete and
independently testable end-to-end.

---

## Phase 3: User Story 2 - Chef Sign-In and Kitchen View Routing (Priority: P1)

**Goal**: Enable active Chefs to sign in on `/staff/login`, automatically land
on `/kitchen` (`Chef 1.1.1`), authorize `GET /api/v1/kitchen/context`
exclusively for `ROLE_CHEF`, and block manual navigation to `/admin`,
`/counter`, `/`, or `/establishments` (`Chef 1.3.1`).

**Independent Test**: Sign in as `CHEF`, verify `/kitchen` landing with
`"Chef"` label and establishment context, verify `GET /api/v1/kitchen/context`
returns `200` for `CHEF` and `403` for `ADMIN`/`COUNTER_MANAGER`/`DINER`, and
verify manual URL navigation to `/admin` or `/counter` redirects back to
`/kitchen`.

### Backend TDD (`US2`)

- [ ] T031 [US2] Expand `StaffRbacIntegrationTest` to cover
  `GET /api/v1/kitchen/context` (`200` for `CHEF`, `403` for `ADMIN`,
  `COUNTER_MANAGER`, and `DINER`) per `contracts/api-v1.md` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/test/java/com/comedor/auth/controller/StaffRbacIntegrationTest.java`
- [ ] T032 [US2] Add `GET /api/v1/kitchen/context` endpoint to
  `StaffContextController` satisfying `T031` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/main/java/com/comedor/auth/controller/StaffContextController.java`

### Frontend TDD (`US2`)

- [ ] T033 [US2] Expand `StaffLandingShell.test.tsx` and `StaffLoginPage.test.tsx`
  to cover `CHEF` login redirect to `/kitchen`, `"Chef"` role label, kitchen
  placeholder, and `CHEF` cross-role redirection from `/admin` and `/counter`
  back to `/kitchen` in `frontend/src/staff/StaffLandingShell.test.tsx`
- [ ] T034 [US2] Update `frontend/src/App.tsx` to wire `/kitchen`
  (`RequireStaffRole` for `CHEF`)

**Checkpoint**: User Stories 1 and 2 (`ADMIN` + `CHEF`) are complete and
independently testable.

---

## Phase 4: User Story 3 - Counter Manager Sign-In and Dispatch View Routing (Priority: P1)

**Goal**: Enable active Counter Managers to sign in on `/staff/login`,
automatically land on `/counter` (`Encargado 1.1.1`), authorize
`GET /api/v1/counter/context` exclusively for `ROLE_COUNTER_MANAGER`, and
restrict manual navigation to `/kitchen`, `/admin`, `/`, or `/establishments`
(`Encargado 1.3.1`).

**Independent Test**: Sign in as `COUNTER_MANAGER`, verify `/counter` landing
with `"Encargado de mostrador"` label and establishment context, verify
`GET /api/v1/counter/context` returns `200` for `COUNTER_MANAGER` and `403` for
all other roles, and verify cross-role URL navigation redirects back to
`/counter`.

### Backend TDD (`US3`)

- [ ] T035 [US3] Expand `StaffRbacIntegrationTest` to cover
  `GET /api/v1/counter/context` (`200` for `COUNTER_MANAGER`, `403` for `ADMIN`,
  `CHEF`, and `DINER`) per `contracts/api-v1.md` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/test/java/com/comedor/auth/controller/StaffRbacIntegrationTest.java`
- [ ] T036 [US3] Add `GET /api/v1/counter/context` endpoint to
  `StaffContextController` satisfying `T035` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/main/java/com/comedor/auth/controller/StaffContextController.java`

### Frontend TDD (`US3`)

- [ ] T037 [US3] Expand `StaffLandingShell.test.tsx` to cover
  `COUNTER_MANAGER` login redirect to `/counter`, `"Encargado de mostrador"`
  role label, counter dispatch placeholder, and cross-role redirection from
  `/kitchen` and `/admin` back to `/counter` in
  `frontend/src/staff/StaffLandingShell.test.tsx`
- [ ] T038 [US3] Update `frontend/src/App.tsx` to wire `/counter`
  (`RequireStaffRole` for `COUNTER_MANAGER`)

**Checkpoint**: All three Staff roles (`ADMIN`, `CHEF`, `COUNTER_MANAGER`) and
their landing shells are independently testable.

---

## Phase 5: User Story 4 - Dual Portal Isolation, Session Lifecycle & Sign-Out (Priority: P2)

**Goal**: Verify complete dual-portal separation (`DINER` vs Staff), mid-session
account suspension and establishment deactivation recovery (`401` ->
`"Tu sesión expiró. Inicia sesión nuevamente."` -> `/staff/login`), reload
persistence, explicit `"Cerrar sesión"` redirecting to `/staff/login`, and
optional subtle cross-portal navigation link on `/login`.

**Independent Test**: Attempt `DINER` login on `/staff/login`, test reload on
`/admin`/`/kitchen`/`/counter`, suspend staff user or disable assigned
establishment mid-session, test `"Cerrar sesión"` from staff views, and verify
cross-portal navigation between `/login` and `/staff/login`.

### Backend TDD (`US4`)

- [ ] T039 [US4] Expand `StaffRbacIntegrationTest` to verify reload
  persistence via `GET /api/v1/staff/me`, mid-session `User.active = false` ->
  `401`, and mid-session `Establishment.enabled = false` -> `401` on `/staff/me`
  and `/{admin|kitchen|counter}/context` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/test/java/com/comedor/auth/controller/StaffRbacIntegrationTest.java`

### Frontend TDD (`US4`)

- [ ] T040 [US4] Update `LoginPage.test.tsx` to verify the subtle navigation
  link to `/staff/login` clears any active form error state when switching
  portals in `frontend/src/auth/LoginPage.test.tsx`
- [ ] T041 [US4] Add subtle navigation link to `/staff/login` (`"¿Eres personal
  del comedor? Ingresá aquí"`) in `frontend/src/auth/LoginPage.tsx` satisfying
  `T040`
- [ ] T042 [US4] Expand `RouteGuards.test.tsx` and `StaffLandingShell.test.tsx`
  to verify mid-session `401` revocation redirects from `/admin`/`/kitchen`/
  `/counter` to `/staff/login` with `"Tu sesión expiró. Inicia sesión
  nuevamente."`, explicit `"Cerrar sesión"` redirects to `/staff/login`, and `*`
  fallback routes authenticated Staff and Diners without loops in
  `frontend/src/routes/RouteGuards.test.tsx`
- [ ] T043 [US4] Update `frontend/src/App.tsx` fallback `*` route handling if
  needed to satisfy `T042`

**Checkpoint**: All 4 User Stories (`US1`–`US4`) are complete and verified.

---

## Phase 6: Polish & Cross-Cutting Verification

**Purpose**: Final compliance verification across `design-taste-frontend-v1`,
code formatting conventions, automated test suites, and `quickstart.md` E2E
validation.

- [ ] T044 Audit `frontend/src/` against
  `.agents/skills/design-taste-frontend-v1/SKILL.md` Section 10 pre-flight
  checklist, `checklists/review.md`, and Constitution Principle VI (zero emojis,
  zero perpetual animations on Staff operational views, `Outfit` + `Plus Jakarta
  Sans`, `min-h-[100dvh]`, Spanish copy)
- [ ] T045 Audit comment and formatting conventions across `backend/` and
  `frontend/` (`//` single-line English comments only in Java/TS without
  `/* */` or `/** */`, `--` in SQL, no CSS comments, 4-space Java / 2-space
  TS/TSX/CSS)
- [ ] T046 Run full backend suite (`./mvnw -B test` inside `backend/`) and full
  frontend suite + build (`npm test -- --run && npm run build` inside
  `frontend/`)
- [ ] T047 Execute end-to-end validation scenarios against Docker Compose
  (`docker compose up -d`, `dev` backend + Vite frontend) per
  `specs/002-staff-access-routing/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Foundational (Phase 1)**: No new setup dependencies; extends Feature 001
  monorepo (`V2` Flyway migration, `JwtService`, `JwtAuthenticationFilter`,
  `SecurityConfig`, `AuthContext`, `RouteGuards`). BLOCKS all User Stories.
- **User Stories (Phases 2–5)**: Depend on Phase 1 completion.
  - `US1` (Administrator + shared Staff auth/login/shell) establishes
    `StaffAuthService`, `StaffAuthController`, `StaffContextController`,
    `StaffLoginPage`, and `StaffLandingShell`.
  - `US2` (Chef) and `US3` (Counter Manager) extend `StaffContextController`
    and `App.tsx` role routes on top of `US1`.
  - `US4` (Dual Portal Isolation & Session Lifecycle) validates cross-portal
    boundaries, mid-session revocation, reload, and sign-out across `US1`–`US3`.
- **Polish (Phase 6)**: Depends on `US1`–`US4` completion.

### Strict Sequential Execution Rule (Principle VII)

- **No parallel execution**: `[P]` markers are intentionally omitted.
- Execute tasks `T001` through `T047` strictly sequentially, adhering to strict
  Test-First (TDD) and atomic 1:1 Git commits referencing the corresponding
  phase GitHub Issue.

---

## Implementation Strategy

### Incremental Delivery Roadmap

1. Complete **Phase 1 (Foundational)** -> `V2` staff establishment schema,
   JWT `establishmentId` validation, `SecurityConfig` RBAC, and unified
   `AuthContext` + `RouteGuards`.
2. Complete **Phase 2 (`US1` — MVP Slice)** -> Administrators sign in on
   `/staff/login` and land on `/admin`.
3. Complete **Phase 3 (`US2`)** -> Chefs sign in and route exclusively to
   `/kitchen`.
4. Complete **Phase 4 (`US3`)** -> Counter Managers sign in and route
   exclusively to `/counter`.
5. Complete **Phase 5 (`US4`)** -> Full dual-portal isolation, mid-session
   revocation recovery, reload persistence, and sign-out verified.
6. Complete **Phase 6 (Polish)** -> Design governance, formatting, full
   test/build suites, and `quickstart.md` E2E verification.
