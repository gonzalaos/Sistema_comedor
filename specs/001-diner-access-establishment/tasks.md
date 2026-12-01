---

description: "Autonomous milestone TDD task list for feature 001"
---

# Tasks: Diner Access and Establishment Selection

**Input**: Design documents from `/specs/001-diner-access-establishment/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`,
`contracts/api-v1.md`, `contracts/frontend-routes.md`, `quickstart.md`,
`checklists/review.md`, `.specify/memory/constitution.md`

**Tests**: Mandatory strict Test-First (TDD) per Constitution Principle II.
Every behavioral unit MUST follow Red (test file) -> Green (production file).

**Organization & Milestone Workflow (Constitution Principle VII)**:

- Tasks are grouped by foundational phases and user stories (`US1`–`US4`) as sequential vertical slices.
- **Autonomous Milestone Execution**: tasks execute sequentially adhering to strict TDD (Red test -> Green implementation), producing 1:1 atomic Git commits referencing the corresponding GitHub Issue.
- Execution proceeds autonomously through each phase or user story, pausing at milestone checkpoints for human review with a consolidated report before advancing to the next milestone.

## Format: `[ID] [Story?] Description with exact file path`

- **[Story]**: Included ONLY in User Story phases (`[US1]`, `[US2]`, `[US3]`,
  `[US4]`). Omitted in Setup, Foundational, and Polish phases.
- **Exact File Path**: Every implementation/test task identifies one concrete
  file path under `docker-compose.yml`, `backend/`, or `frontend/`.

---

## Phase 1: Setup (Shared Monorepo Bootstrap)

**Purpose**: Initialize Docker Compose infrastructure, Java 21 + Spring Boot 3
backend (`backend/`), and React + Vite + Tailwind CSS v4 frontend (`frontend/`).

- [X] T001 Create local PostgreSQL 16 and Mailpit service definitions in
  `docker-compose.yml`
- [X] T002 Create Maven build descriptor (`pom.xml`) with Spring Boot 3.4,
  Security, JPA, Validation, Flyway, JJWT, and Testcontainers dependencies in
  `backend/pom.xml`
- [X] T003 Initialize Maven Wrapper (`./mvnw`, `mvnw.cmd`, `.mvn/wrapper/`)
  inside `backend/` via `mvn wrapper:wrapper` or Spring Boot wrapper init
- [X] T004 Create base Spring Boot configuration (datasource, Flyway enabled,
  `ddl-auto=validate`, JWT `24h` TTL property) in
  `backend/src/main/resources/application.yml`
- [X] T005 Create `dev` Spring profile configuration (`spring.profiles.active`
  dev datasource/logging defaults) in
  `backend/src/main/resources/application-dev.yml`
- [X] T006 Create Spring Boot entry point class in
  `backend/src/main/java/com/comedor/ComedorApplication.java`
- [X] T007 Create frontend package manifest with React 19, Vite 6, TypeScript,
  Tailwind CSS v4, `@tailwindcss/vite`, `react-router-dom`,
  `@tanstack/react-query`, `@phosphor-icons/react`, `framer-motion`, Vitest,
  and React Testing Library in `frontend/package.json`
- [X] T008 Create Vite and Vitest configuration (`@tailwindcss/vite`, `jsdom`
  environment, test setup) in `frontend/vite.config.ts`
- [X] T009 Create strict TypeScript compiler configuration in
  `frontend/tsconfig.json`
- [X] T010 Create HTML document shell loading `Outfit` and `Plus Jakarta Sans`
  fonts (excluding `Inter`) in `frontend/index.html`
- [X] T011 Create Tailwind v4 stylesheet and Diner Portal editorial tokens
  (`#FAF9F6`, `#18181B`, `#B45309`, `min-h-[100dvh]`) per
  `design-taste-frontend-v1` in `frontend/src/index.css`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core Flyway schema, JPA domain entities/repositories, shared NFD
text/JWT/security/error infrastructure (TDD), and frontend core client/auth
context (TDD) required before any User Story.

**CRITICAL**: All Phase 2 tasks MUST complete sequentially before Phase 3.

### Database Schema & Core Domain Models

- [X] T012 Create Flyway PostgreSQL migration defining `establishments`
  (`data-model.md`: `establishments.id`, `establishments.name`,
  `establishments.normalized_name`, `establishments.enabled`,
  `establishments.open`, `establishments.created_at`,
  `establishments.updated_at`, `idx_establishments_enabled_name`) and `users`
  (`data-model.md`: `users.id`, `users.email` with `uk_users_email`,
  `users.password_hash`, `users.role` with `chk_users_role`, `users.active`,
  `users.deleted_at`, `users.active_establishment_id` with
  `fk_users_active_establishment`, `users.created_at`, `users.updated_at`) in
  `backend/src/main/resources/db/migration/V1__init_diner_access.sql`
- [X] T013 Create `UserRole` enum (`DINER`, `CHEF`, `COUNTER_MANAGER`, `ADMIN`)
  per `data-model.md` `users.role` in
  `backend/src/main/java/com/comedor/auth/model/UserRole.java`
- [X] T014 Create `Establishment` JPA entity mapping `establishments.id`,
  `establishments.name`, `establishments.normalized_name`,
  `establishments.enabled`, `establishments.open`, `establishments.created_at`,
  and `establishments.updated_at` per `data-model.md` in
  `backend/src/main/java/com/comedor/establishment/model/Establishment.java`
- [X] T015 Create `EstablishmentRepository` JPA repository interface in
  `backend/src/main/java/com/comedor/establishment/repository/EstablishmentRepository.java`
- [X] T016 Create `User` JPA entity mapping `users.id`, `users.email`,
  `users.password_hash`, `users.role`, `users.active`, `users.deleted_at`,
  `users.active_establishment_id`, `users.created_at`, and `users.updated_at`
  per `data-model.md` in
  `backend/src/main/java/com/comedor/auth/model/User.java`
- [X] T017 Create `UserRepository` JPA repository interface (`findByEmail`,
  `existsByEmail`) in
  `backend/src/main/java/com/comedor/auth/repository/UserRepository.java`

### Shared Backend Utilities, Error Mapping & Security (Strict TDD)

- [X] T018 Write unit tests for `TextNormalizer` (email trim + lowercase, NFD
  diacritic folding, collapsing repeated spaces, preserving hyphens/punctuation)
  in `backend/src/test/java/com/comedor/shared/text/TextNormalizerTest.java`
- [X] T019 Implement `TextNormalizer` utility satisfying `T018` in
  `backend/src/main/java/com/comedor/shared/text/TextNormalizer.java`
- [X] T020 Create `ApiErrorResponse` record matching `contracts/api-v1.md`
  standard error payload (`code`, `message`, `fieldErrors`, `timestamp`) in
  `backend/src/main/java/com/comedor/shared/exception/ApiErrorResponse.java`
- [X] T021 Create `ApiException` runtime exception carrying HTTP status, error
  code, Spanish message, and optional `fieldErrors` in
  `backend/src/main/java/com/comedor/shared/exception/ApiException.java`
- [X] T022 Write unit/MockMvc tests for `GlobalExceptionHandler` (`400`
  `VALIDATION_ERROR`, `409` `uk_users_email` concurrent
  `DataIntegrityViolationException` -> `EMAIL_ALREADY_EXISTS`, and `500`
  `INTERNAL_ERROR` Spanish fallback) per `contracts/api-v1.md` in
  `backend/src/test/java/com/comedor/shared/exception/GlobalExceptionHandlerTest.java`
- [X] T023 Implement `GlobalExceptionHandler` (`@RestControllerAdvice`)
  satisfying `T022` in
  `backend/src/main/java/com/comedor/shared/exception/GlobalExceptionHandler.java`
- [X] T024 Create `JwtProperties` configuration binding (`secret`,
  `expirationSeconds` defaulting to `86400`) in
  `backend/src/main/java/com/comedor/shared/security/JwtProperties.java`
- [X] T025 Write unit tests for `JwtService` (HS256 signing, `24h` TTL claim,
  user ID/email/role extraction, expired and invalid signature rejection) in
  `backend/src/test/java/com/comedor/shared/security/JwtServiceTest.java`
- [X] T026 Implement `JwtService` satisfying `T025` in
  `backend/src/main/java/com/comedor/shared/security/JwtService.java`
- [X] T027 Create `AuthenticatedUser` principal record (`userId`, `email`,
  `role`) in
  `backend/src/main/java/com/comedor/shared/security/AuthenticatedUser.java`
- [X] T028 Write unit tests for `JwtAuthenticationFilter` (valid `DINER` token,
  missing/expired token, mid-session suspended `users.active = false` or
  `users.deleted_at != null` rejection) in
  `backend/src/test/java/com/comedor/shared/security/JwtAuthenticationFilterTest.java`
- [X] T029 Implement `JwtAuthenticationFilter` validating JWT and DB
  `User.active` / `User.deletedAt` per `data-model.md` in
  `backend/src/main/java/com/comedor/shared/security/JwtAuthenticationFilter.java`
- [X] T030 Implement `SecurityConfig` (`BCryptPasswordEncoder` strength 10,
  stateless JWT filter, public `/api/v1/diner/auth/**`, `ROLE_DINER` guard on
  `/api/v1/diner/**` and `/api/v1/establishments/**`, `401`/`403` JSON handlers,
  and Vite CORS) in
  `backend/src/main/java/com/comedor/shared/security/SecurityConfig.java`
- [X] T031 Create Testcontainers PostgreSQL 16 integration base test class in
  `backend/src/test/java/com/comedor/shared/AbstractIntegrationTest.java`

### Shared Frontend Core (Strict TDD)

- [X] T032 Create Vitest + React Testing Library setup file in
  `frontend/src/test/setup.ts`
- [X] T033 Create TypeScript API types (`DinerProfile`, `EstablishmentSummary`,
  `AuthResponse`, `ApiErrorPayload`) per `contracts/api-v1.md` in
  `frontend/src/api/types.ts`
- [X] T034 Write unit tests for `apiClient` (`Authorization: Bearer` header,
  structured Spanish `ApiErrorPayload` parsing, `401` expiry callback, network/
  `5xx` error mapping) in `frontend/src/api/apiClient.test.ts`
- [X] T035 Implement typed `apiClient` satisfying `T034` in
  `frontend/src/api/apiClient.ts`
- [X] T036 Write Vitest + RTL tests for `AuthContext` (`localStorage` token
  hydration, `/diner/me` startup check, `signOut` keeping server venue, `401`
  expiry notice, and `staleEstablishmentCleared` notice) per
  `contracts/frontend-routes.md` in `frontend/src/auth/AuthContext.test.tsx`
- [X] T037 Implement `AuthContext` and `useAuth` hook satisfying `T036` in
  `frontend/src/auth/AuthContext.tsx`
- [X] T038 Write unit tests for frontend NFD search helper (accent folding,
  lowercasing, whitespace collapsing, literal hyphen/punctuation handling) in
  `frontend/src/establishments/normalizeText.test.ts`
- [X] T039 Implement `normalizeForSearch` helper satisfying `T038` in
  `frontend/src/establishments/normalizeText.ts`
- [X] T040 Create `AppLayout` editorial shell (`min-h-[100dvh]`,
  `MotionConfig reducedMotion="user"`, Diner Portal warm light framing) per
  `contracts/frontend-routes.md` in `frontend/src/components/AppLayout.tsx`
- [X] T041 Create `App.tsx` configuring `QueryClientProvider`, `BrowserRouter`,
  and `AuthProvider` in `frontend/src/App.tsx`
- [X] T042 Create `main.tsx` mounting `App` and importing `index.css` in
  `frontend/src/main.tsx`

**Checkpoint**: Monorepo foundation, PostgreSQL schema, JWT/security filters,
and frontend auth/API client ready — User Story 1 can begin.

---

## Phase 3: User Story 1 - Diner Account Registration (Priority: P1) MVP

**Goal**: Enable unauthenticated visitors to register a `DINER` account with
email, password, and password confirmation, enforce normalized email uniqueness
and password rules on client and server, start an immediate session, and
redirect to `/establishments`.

**Independent Test**: Submit valid registration (with mixed-case/whitespace
email), duplicate email across casings, invalid email/weak password/mismatched
confirmation, and concurrent duplicate submission; verify persisted `users` row,
immediate JWT session, canonical Spanish errors, and redirect to
`/establishments`.

### Backend TDD (`US1`)

- [X] T043 [US1] Write unit tests for `PasswordPolicy` (`8..72` UTF-8 bytes,
  `>= 1` letter, `>= 1` digit, verbatim whitespace preserved, whitespace-only
  rejected, confirmation mismatch) per `spec.md` `FR-004` and
  `contracts/api-v1.md` in
  `backend/src/test/java/com/comedor/auth/service/PasswordPolicyTest.java`
- [X] T044 [US1] Implement `PasswordPolicy` returning canonical Spanish messages
  from `contracts/api-v1.md` satisfying `T043` in
  `backend/src/main/java/com/comedor/auth/service/PasswordPolicy.java`
- [X] T045 [US1] Create `DinerRegisterRequest` DTO (`email`, `password`,
  `confirmPassword`) in
  `backend/src/main/java/com/comedor/auth/dto/DinerRegisterRequest.java`
- [X] T046 [US1] Create `EstablishmentSummaryDto` DTO (`id`, `name`, `open`) per
  `contracts/api-v1.md` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/main/java/com/comedor/establishment/dto/EstablishmentSummaryDto.java`
- [X] T047 [US1] Create `DinerProfileDto` DTO (`id`, `email`, `role`,
  `activeEstablishment`, `staleEstablishmentCleared`) per `contracts/api-v1.md`
  in `backend/src/main/java/com/comedor/auth/dto/DinerProfileDto.java`
- [X] T048 [US1] Create `AuthResponseDto` DTO (`accessToken`, `tokenType`,
  `expiresAt`, `diner`) per `contracts/api-v1.md` in
  `backend/src/main/java/com/comedor/auth/dto/AuthResponseDto.java`
- [X] T049 [US1] Write unit tests for `DinerAuthService.register` (email
  normalization, `409 EMAIL_ALREADY_EXISTS`, BCrypt hashing, `DINER` role,
  `active = true`, `activeEstablishment = null`, immediate JWT) in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/test/java/com/comedor/auth/service/DinerRegistrationServiceTest.java`
- [X] T050 [US1] Implement `DinerAuthService.register` enforcing `data-model.md`
  `users.email` (`<= 254`, normalized unique), `users.password_hash` (BCrypt),
  `users.role` (`DINER`), `users.active` (`true`), `users.deleted_at` (`NULL`),
  and `users.active_establishment_id` (`NULL`) in
  `backend/src/main/java/com/comedor/auth/service/DinerAuthService.java`
- [X] T051 [US1] Write `MockMvc` + Testcontainers integration tests for
  `POST /api/v1/diner/auth/register` (`201`, `400` canonical `fieldErrors`,
  `409` duplicate across casings, concurrent `uk_users_email` `409` handling)
  per `contracts/api-v1.md` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/test/java/com/comedor/auth/controller/DinerRegistrationIntegrationTest.java`
- [X] T052 [US1] Implement `DinerAuthController` exposing
  `POST /api/v1/diner/auth/register` per `contracts/api-v1.md` in
  `backend/src/main/java/com/comedor/auth/controller/DinerAuthController.java`

### Frontend TDD (`US1`)

- [X] T053 [US1] Write Vitest + RTL behavior tests for `RegisterPage` (canonical
  Spanish field errors, `type="button"` password visibility toggles with
  `aria-label`, `409` duplicate banner, `5xx`/network error keeping email,
  invalid submit blocked, redirect to `/establishments` on `201`) per
  `contracts/frontend-routes.md` in `frontend/src/auth/RegisterPage.test.tsx`
- [X] T054 [US1] Implement `RegisterPage` (`design-taste-frontend-v1` asymmetric
  editorial split layout, `@phosphor-icons/react`,
  `aria-invalid`/`role="alert"`) satisfying `T053` in
  `frontend/src/auth/RegisterPage.tsx`
- [X] T055 [US1] Update `frontend/src/App.tsx` to register the `/register`
  route

**Checkpoint**: User Story 1 (`Register`) is complete and independently
testable.

---

## Phase 4: User Story 2 - Diner Sign-In, Sign-Out & Guards (Priority: P1)

**Goal**: Enable registered diners to sign in via the Diner Portal, block Staff
accounts (`CHEF`, `COUNTER_MANAGER`, `ADMIN`) and inactive accounts with a
uniform `401` `"Credenciales inválidas."` error, support explicit sign-out, and
enforce public/protected/expired route guards.

**Independent Test**: Sign in with valid `DINER` accounts (with and without
saved venue), wrong password, unknown email, suspended `DINER`, and Staff
accounts; verify identical `401` behavior, route guards (`/login`, `/register`,
`/establishments`, `/`), and explicit sign-out.

### Backend TDD (`US2`)

- [X] T056 [US2] Create `DinerLoginRequest` DTO (`email`, `password`) in
  `backend/src/main/java/com/comedor/auth/dto/DinerLoginRequest.java`
- [X] T057 [US2] Write unit tests for `DinerAuthService.login` (normalized email
  lookup, valid `DINER` routing with/without saved venue, uniform `401` for
  unknown email, wrong password, `users.active = false`, `users.deleted_at !=
  null`, and Staff roles) in
  `backend/src/test/java/com/comedor/auth/service/DinerLoginServiceTest.java`
- [X] T058 [US2] Implement `DinerAuthService.login` validating `data-model.md`
  `users.email`, `users.password_hash`, `users.role` (`DINER` only),
  `users.active`, `users.deleted_at`, and `users.active_establishment_id` in
  `backend/src/main/java/com/comedor/auth/service/DinerAuthService.java`
- [X] T059 [US2] Write `MockMvc` + Testcontainers integration tests for
  `POST /api/v1/diner/auth/login` (`200`, `400` blank/malformed login input
  without complexity rules, uniform `401` `"Credenciales inválidas."` across
  bad password, unknown email, inactive diner, and Staff roles) per
  `contracts/api-v1.md` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/test/java/com/comedor/auth/controller/DinerLoginIntegrationTest.java`
- [X] T060 [US2] Add `POST /api/v1/diner/auth/login` endpoint to
  `backend/src/main/java/com/comedor/auth/controller/DinerAuthController.java`

### Frontend TDD (`US2`)

- [X] T061 [US2] Write Vitest + RTL tests for `RouteGuards` (`PublicOnlyRoute`,
  `RequireDinerAuth`, `RequireEstablishment`, expired-session notice) per
  `contracts/frontend-routes.md` in `frontend/src/routes/RouteGuards.test.tsx`
- [X] T062 [US2] Implement `RouteGuards` satisfying `T061` in
  `frontend/src/routes/RouteGuards.tsx`
- [X] T063 [US2] Write Vitest + RTL tests for `LoginPage` (only email format +
  non-empty password validation, `type="button"` toggle with `aria-label`,
  uniform `401` banner, `5xx`/network error preserving email, expired-session
  notice, and navigation on `200`) per `contracts/frontend-routes.md` in
  `frontend/src/auth/LoginPage.test.tsx`
- [X] T064 [US2] Implement `LoginPage` (`design-taste-frontend-v1` editorial
  split layout) satisfying `T063` in `frontend/src/auth/LoginPage.tsx`
- [X] T065 [US2] Update `frontend/src/App.tsx` to wire `/login` and route
  guards

**Checkpoint**: User Stories 1 and 2 (`Register`, `Login`, `RouteGuards`) are
independently testable.

---

## Phase 5: User Story 3 - Venue Search, Badges & Selection (Priority: P2)

**Goal**: Allow authenticated diners to browse enabled establishments with
`"Abierto"` / `"Cerrado"` badges, filter in real time with NFD accent/case
insensitivity, select either open or closed venues, and view the active venue
home screen with Sprint 3 catalog placeholder.

**Independent Test**: Authenticate a `DINER`, list enabled open/closed venues
while excluding deactivated venues, search using whitespace/accents/unmatched
terms, test `loading`/`empty`/`no-results`/`error+Reintentar`, select open and
closed venues, and verify `/` home screen.

### Backend TDD (`US3`)

- [X] T066 [US3] Create `SelectEstablishmentRequest` DTO (`establishmentId`
  `@NotNull` UUID) per `contracts/api-v1.md` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/main/java/com/comedor/establishment/dto/SelectEstablishmentRequest.java`
- [X] T067 [US3] Write unit tests for `EstablishmentService` (listing only
  `establishments.enabled = true`, including `open = true` and `open = false`,
  ascending `name` order, optional NFD `?q=` filter on
  `establishments.normalized_name`, selecting open/closed enabled venue,
  rejecting `enabled = false`/missing UUID, idempotent `PUT`) in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/test/java/com/comedor/establishment/service/EstablishmentServiceTest.java`
- [X] T068 [US3] Implement `EstablishmentService` enforcing `data-model.md`
  `establishments.id`, `establishments.name`, `establishments.normalized_name`,
  `establishments.enabled`, `establishments.open`, and
  `users.active_establishment_id` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/main/java/com/comedor/establishment/service/EstablishmentService.java`
- [X] T069 [US3] Write `MockMvc` + Testcontainers integration tests for
  `GET /api/v1/establishments` and `PUT /api/v1/diner/active-establishment`
  (`200`, `?q=` NFD filtering, `400` invalid UUID, `401` unauthenticated or
  expired, `403` Staff JWT on Diner endpoints, `404`
  `ESTABLISHMENT_UNAVAILABLE`, idempotent re-selection) per
  `contracts/api-v1.md` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/test/java/com/comedor/establishment/controller/EstablishmentIntegrationTest.java`
- [X] T070 [US3] Implement `EstablishmentController` exposing
  `GET /api/v1/establishments` and `PUT /api/v1/diner/active-establishment` in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/main/java/com/comedor/establishment/controller/EstablishmentController.java`
- [X] T071 [US3] Implement `@Profile("dev")` `DevSeedInitializer` seeding
  `"Comedor Central"`, `"Comedor Norte"`, `"Comedor Unión"`,
  `"Comedor Suspendido"`, and sample Staff `chef.dev@comedor.local`
  (`role = CHEF`) per `data-model.md` Dev Seed Dataset in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/main/java/com/comedor/establishment/config/DevSeedInitializer.java`

### Frontend TDD (`US3`)

- [X] T072 [US3] Write Vitest + RTL behavior tests for `EstablishmentSelectPage`
  (`loading` skeleton, `"Abierto"`/`"Cerrado"` visible text badges, real-time
  NFD filtering, empty state, no-results + `"Limpiar búsqueda"` returning focus,
  fetch/mutation `5xx` error + `"Reintentar"` preserving query, `404`
  unavailable refresh, `isPending` double-click prevention, keyboard `<button>`
  selection for open and closed venues) per `contracts/frontend-routes.md` in
  `frontend/src/establishments/EstablishmentSelectPage.test.tsx`
- [X] T073 [US3] Implement `EstablishmentSelectPage`
  (`design-taste-frontend-v1` Tailwind Grid, `@phosphor-icons/react`,
  `framer-motion` stagger, accessible contrast) satisfying `T072` in
  `frontend/src/establishments/EstablishmentSelectPage.tsx`
- [X] T074 [US3] Write Vitest + RTL tests for `DinerHomePage` (active venue
  header, `"Abierto"`/`"Cerrado"` badge, Spanish closed-venue notice when
  `open === false`, `"Catálogo disponible próximamente"` placeholder without
  fake cart controls, `"Cambiar establecimiento"`, `"Cerrar sesión"`) per
  `contracts/frontend-routes.md` in
  `frontend/src/establishments/DinerHomePage.test.tsx`
- [X] T075 [US3] Implement `DinerHomePage` satisfying `T074` in
  `frontend/src/establishments/DinerHomePage.tsx`
- [X] T076 [US3] Update `frontend/src/App.tsx` to wire `/establishments`, `/`,
  and `*` fallback routes

**Checkpoint**: User Stories 1, 2, and 3 are independently testable end-to-end.

---

## Phase 6: User Story 4 - Persistence, Switching & Recovery (Priority: P3)

**Goal**: Persist the active establishment server-side across browser reloads,
sign-out/sign-in cycles, and multiple devices; support switching venues
mid-session; enforce mid-session suspension (`401`); and automatically clear
deactivated selections with a Spanish notice.

**Independent Test**: Select an establishment, reload via
`GET /api/v1/diner/me`, switch to another venue, sign out and sign back in,
suspend account mid-session, and deactivate the saved venue (`enabled = false`)
to verify stale-selection clearing and Spanish fallback notice.

### Backend TDD (`US4`)

- [X] T077 [US4] Write `MockMvc` + Testcontainers integration tests for
  `GET /api/v1/diner/me`, reload/re-login persistence of
  `users.active_establishment_id`, switching establishments, mid-session account
  suspension (`users.active = false` -> `401`), and automatic clearing when
  `establishments.enabled = false` (`staleEstablishmentCleared: true` on
  `/login` and `/diner/me`) in
  <!-- markdownlint-disable-next-line MD013 -->
  `backend/src/test/java/com/comedor/auth/controller/DinerSessionPersistenceIntegrationTest.java`
- [X] T078 [US4] Implement `DinerAuthService.getCurrentDiner` (and shared stale
  deactivated-venue atomic cleanup of `users.active_establishment_id` per
  `data-model.md`) in
  `backend/src/main/java/com/comedor/auth/service/DinerAuthService.java`
- [X] T079 [US4] Add `GET /api/v1/diner/me` endpoint to
  `backend/src/main/java/com/comedor/auth/controller/DinerAuthController.java`

### Frontend TDD (`US4`)

- [X] T080 [US4] Write Vitest + RTL tests for reload persistence, switching from
  `"Comedor Central"` to `"Comedor Norte"`, sign-out preserving server venue on
  re-login, and deactivated-venue `staleNotice` banner on `/establishments` in
  `frontend/src/establishments/VenuePersistenceFlow.test.tsx`
- [X] T081 [US4] Update `EstablishmentSelectPage` to render and dismiss
  `staleNotice` (`role="alert"`) when redirected from a deactivated venue in
  `frontend/src/establishments/EstablishmentSelectPage.tsx`

**Checkpoint**: All 4 User Stories (`US1`–`US4`) are complete and verified.

---

## Phase 7: Polish & Cross-Cutting Verification

**Purpose**: Final compliance verification across design governance, code
formatting conventions, automated test suites, and quickstart E2E validation.

- [X] T082 Audit `frontend/src/` against
  `~/.agents/skills/design-taste-frontend-v1/SKILL.md` Section 10 pre-flight
  checklist, `checklists/review.md`, and accessibility rules (fix any finding
  adhering to design tokens)
- [X] T083 Audit comment and formatting conventions across `backend/` and
  `frontend/` (`//` single-line English comments only in Java/TS without
  `/* */` or `/** */`, `--` in SQL, no CSS comments, 4-space Java / 2-space
  TS/TSX/CSS)
- [X] T084 Run full backend suite (`./mvnw test` inside `backend/`) and full
  frontend suite (`npm test -- --run` inside `frontend/`)
- [X] T085 Execute end-to-end validation scenarios against Docker Compose
  (`docker compose up -d`, `dev` backend + Vite frontend) per
  `specs/001-diner-access-establishment/quickstart.md`

---

## Phase 8: Post-Review Refinements (Single Login Error, Table View & Selection Sign-Out)

**Purpose**: Apply post-review UX and authentication refinements: single
`"Credenciales inválidas."` banner on public `/login` `401` (never triggering
expired-session notice), 2-column clickable editorial table on `/establishments`
with row skeletons and `"Actual"` badge, and `"Cerrar sesión"` from
`/establishments` clearing `active_establishment_id` server-side before logout.

- [X] T086 Synchronize all Feature 001 specification artifacts (`spec.md`,
  `plan.md`, `data-model.md`, `research.md`, `contracts/api-v1.md`,
  `contracts/frontend-routes.md`, `quickstart.md`, `tasks.md`) with the
  2026-11-30 refinements
- [X] T087 [US4] Write unit and MockMvc integration tests for idempotent
  `DELETE /api/v1/diner/active-establishment` (`204`, `401`, `403`, clearing
  `users.active_establishment_id`) in
  `backend/src/test/java/com/comedor/establishment/service/EstablishmentServiceTest.java`
  and
  `backend/src/test/java/com/comedor/establishment/controller/EstablishmentIntegrationTest.java`
- [X] T088 [US4] Implement `EstablishmentService.clearActiveEstablishment` and
  `DELETE /api/v1/diner/active-establishment` endpoint in
  `backend/src/main/java/com/comedor/establishment/service/EstablishmentService.java`
  and
  `backend/src/main/java/com/comedor/establishment/controller/EstablishmentController.java`
- [X] T089 [US2] Write Vitest tests ensuring public `/diner/auth/login` `401`
  responses NEVER invoke `unauthorizedHandler` or display `expiredNotice` in
  `frontend/src/api/apiClient.test.ts` and `frontend/src/auth/LoginPage.test.tsx`
- [X] T090 [US2] Fix `frontend/src/api/apiClient.ts` so `unauthorizedHandler`
  triggers strictly on protected endpoints (excluding `/diner/auth/login` and
  `/diner/auth/register`)
- [X] T091 [US3] [US4] Write Vitest + RTL tests for the 2-column clickable
  editorial table (`Establecimiento`, `Estado`), table-row skeletons, subtle
  `"Actual"` badge, and `"Cerrar sesión"` from `/establishments` calling
  `DELETE /api/v1/diner/active-establishment` (success -> `/login`, `5xx`/network
  error -> stays on `/establishments` with Spanish alert) in
  `frontend/src/establishments/EstablishmentSelectPage.test.tsx` and
  `frontend/src/establishments/VenuePersistenceFlow.test.tsx`
- [X] T092 [US3] [US4] Refactor `frontend/src/establishments/EstablishmentSelectPage.tsx`
  to the 2-column clickable editorial table adhering strictly to
  `design-taste-frontend-v1` and wire `"Cerrar sesión"` with server-side venue
  clearing, then re-verify full backend/frontend test suites and Section 10
  pre-flight checklist

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; establishes `docker-compose.yml`,
  `backend/` Maven build, and `frontend/` Vite + Tailwind v4 baseline.
- **Foundational (Phase 2)**: Depends on Phase 1; blocks all User Stories
  (`V1` schema, entities, `TextNormalizer`, `GlobalExceptionHandler`,
  `JwtService`, `SecurityConfig`, `apiClient`, `AuthContext`).
- **User Stories (Phases 3–6)**: Depend on Phase 2 completion.
  - `US1` (Registration) and `US2` (Sign-In/Guards) share `DinerAuthService` /
    `DinerAuthController` and execute sequentially (`US1` -> `US2`).
  - `US3` (Establishment Search & Selection) builds on authenticated `DINER`
    sessions from `US1`/`US2`.
  - `US4` (Persistence, Switching & Deactivated Recovery) builds on `US3`
    selection and completes `GET /api/v1/diner/me`.
- **Polish (Phase 7)**: Depends on `US1`–`US4` completion.

### Milestone Execution Rule (Principle VII)

- **Sequential TDD within Milestones**: Execute tasks `T001` through `T085` sequentially following strict Test-First (Red -> Green -> Refactor).
- **Atomic Git Commits**: Produce 1:1 atomic commits for each completed task referencing the corresponding issue.
- **Milestone Checkpoints**: Pause exclusively at the completion of each phase or user story milestone, presenting a consolidated pedagogical report in Spanish (completed tasks, test suite results, commits, next steps) and awaiting confirmation to proceed.

---

## Implementation Strategy

### Incremental Delivery Roadmap

1. Complete **Phase 1 (Setup)** + **Phase 2 (Foundational)** -> runnable
   PostgreSQL/Mailpit, Flyway `V1` schema, and JWT security skeleton.
2. Complete **Phase 3 (`US1` — MVP Slice)** -> new visitors can register and
   receive an authenticated session.
3. Complete **Phase 4 (`US2`)** -> returning diners can sign in/out with strict
   role/portal isolation and route guards.
4. Complete **Phase 5 (`US3`)** -> diners search enabled venues with NFD accent
   folding, `"Abierto"`/`"Cerrado"` badges, and select open or closed venues.
5. Complete **Phase 6 (`US4`)** -> active venue persists server-side across
   reloads/devices and recovers cleanly if deactivated.
6. Complete **Phase 7 (Polish)** -> full compliance, formatting, test, and
   `quickstart.md` E2E verification.
