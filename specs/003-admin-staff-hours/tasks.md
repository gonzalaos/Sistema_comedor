---

description: "Autonomous milestone TDD task list for feature 003"
---

# Tasks: Admin Staff Management and Establishment Operating Hours

**Input**: Design documents from `/specs/003-admin-staff-hours/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/api-v1.md`, `contracts/frontend-routes.md`, `quickstart.md`, `.impeccable/surfaces/frontend-src-admin-adminworkspacepage-tsx.md`, `.specify/memory/constitution.md`

**Tests**: Mandatory strict Test-First (TDD) per Constitution Principle II. Every behavioral unit MUST follow Red (write automated test file and verify failure) -> Green (implement production file) -> Refactor.

**Organization & Milestone Workflow (Constitution Principle VII)**:

- No monorepo bootstrap Setup phase is needed (`backend/` and `frontend/` already exist from Features 001–002). Execution starts with **Phase 1: Foundational**, continues with vertical-slice User Stories (**Phase 2: `US1`**, **Phase 3: `US2`**, **Phase 4: `US3`**), and concludes with **Phase 5: Polish & Cross-Cutting Verification**.
- **Strict Sequential Execution**: All `[P]` parallel markers are omitted. Tasks execute strictly sequentially in Red -> Green order with 1:1 atomic Git commits referencing their corresponding phase/story GitHub Issue (created via `/speckit-taskstoissues`).
- **Milestone Checkpoints**: Execution pauses at each phase checkpoint to present a consolidated pedagogical report in Spanish and await confirmation before starting the next phase.

## Format: `[TaskID] [Story?] Description with exact file path`

- **[Story]**: Included ONLY in User Story phases (`[US1]`, `[US2]`, `[US3]`). Omitted in Foundational (Phase 1) and Polish (Phase 5).
- **Exact File Path**: Every task targets one concrete file path under `backend/` or `frontend/`.

---

## Phase 1: Foundational (Blocking Prerequisites)

**Purpose**: Establish Flyway `V3` schema and entity extensions, deterministic `Clock` bean, name/slug normalization, temporary password generator, `spring-boot-starter-mail` + `EmailSender` port/adapters, `GlobalExceptionHandler` contact-email conflict mapping, lightweight frontend role synchronization, and the base `/admin` workspace shell (`AdminWorkspacePage` + `AdminSidebarNav`) under `impeccable` governance.

**CRITICAL**: All Phase 1 tasks MUST complete sequentially before Phase 2 (`US1`).

### Backend Schema, Entities, Repositories & Dev Seed

- [X] T001 Add `spring-boot-starter-mail` dependency per `plan.md` in `backend/pom.xml`
- [X] T002 Configure default Spring Mail properties (`spring.mail.*`) and Mailpit `dev` SMTP host (`localhost:1025`) in `backend/src/main/resources/application.yml`
- [X] T003 Configure `dev` profile Mailpit SMTP settings (`localhost:1025`, auth disabled) in `backend/src/main/resources/application-dev.yml`
- [X] T004 Create Flyway PostgreSQL migration `V3` adding `Establishment.slug` (`uk_establishments_slug`), `Establishment.timezone` (`'America/Argentina/Buenos_Aires'`), `establishment_operating_hours` table (`EstablishmentOperatingHours.id`, `EstablishmentOperatingHours.establishmentId`, `EstablishmentOperatingHours.dayOfWeek`, `EstablishmentOperatingHours.open` mapped to `is_open`, `EstablishmentOperatingHours.openTime`, `EstablishmentOperatingHours.closeTime`, `EstablishmentOperatingHours.createdAt`, `EstablishmentOperatingHours.updatedAt`, `uk_operating_hours_est_day`, `chk_operating_hours_day`, `chk_operating_hours_range`), `User.firstName`, `User.lastName`, `User.contactEmail` (`uk_users_staff_contact_email`, `chk_users_staff_profile`) — adding nullable columns, backfilling pre-existing `establishments.slug` (disambiguated), `establishment_operating_hours` (open -> 24/7, closed -> closed), and seeded staff names/contact emails BEFORE enforcing `NOT NULL` and check/unique constraints per `data-model.md` in `backend/src/main/resources/db/migration/V3__admin_staff_and_operating_hours.sql`
- [X] T005 Update `Establishment` entity adding `Establishment.slug` (`uk_establishments_slug`), `Establishment.timezone`, and preserving `Establishment.id`, `Establishment.name`, `Establishment.normalizedName`, `Establishment.enabled`, `Establishment.open`, `Establishment.createdAt`, `Establishment.updatedAt` compatibility per `data-model.md` in `backend/src/main/java/com/comedor/establishment/model/Establishment.java`
- [X] T006 Create `EstablishmentOperatingHours` JPA entity mapping `EstablishmentOperatingHours.id`, `EstablishmentOperatingHours.establishmentId`, `EstablishmentOperatingHours.dayOfWeek`, `EstablishmentOperatingHours.open`, `EstablishmentOperatingHours.openTime`, `EstablishmentOperatingHours.closeTime`, `EstablishmentOperatingHours.createdAt`, and `EstablishmentOperatingHours.updatedAt` per `data-model.md` in `backend/src/main/java/com/comedor/establishment/model/EstablishmentOperatingHours.java`
- [X] T007 Create `EstablishmentOperatingHoursRepository` for querying and replacing an establishment's `MONDAY`–`SUNDAY` rows (`EstablishmentOperatingHours.establishmentId`, `EstablishmentOperatingHours.dayOfWeek`) per `data-model.md` in `backend/src/main/java/com/comedor/establishment/repository/EstablishmentOperatingHoursRepository.java`
- [X] T008 Update `EstablishmentRepository` with `existsBySlug` and establishment lock/lookup helpers (`Establishment.slug`, `Establishment.id`) per `data-model.md` in `backend/src/main/java/com/comedor/establishment/repository/EstablishmentRepository.java`
- [X] T009 Update `User` entity adding `User.firstName`, `User.lastName`, and `User.contactEmail` alongside `User.id`, `User.email`, `User.passwordHash`, `User.role`, `User.active`, `User.deletedAt`, `User.activeEstablishmentId`, `User.establishmentId`, `User.createdAt`, and `User.updatedAt` per `data-model.md` in `backend/src/main/java/com/comedor/auth/model/User.java`
- [X] T010 Update `UserRepository` with `existsByContactEmail`, `findByEstablishmentIdAndActiveTrueAndDeletedAtIsNullOrderByCreatedAtAsc`, `findByIdAndEstablishmentIdAndActiveTrueAndDeletedAtIsNull`, and `countByEstablishmentIdAndRoleAndActiveTrueAndDeletedAtIsNull` (`User.contactEmail`, `User.establishmentId`, `User.role`, `User.active`, `User.deletedAt`) per `data-model.md` in `backend/src/main/java/com/comedor/auth/repository/UserRepository.java`
- [X] T011 Update `@Profile("dev")` `DevSeedInitializer` to assign `Establishment.slug` / `Establishment.timezone`, seed initial 7-day `EstablishmentOperatingHours` (`Comedor Central` and `Comedor Unión` 24/7; `Comedor Norte` closed), and populate `User.firstName`, `User.lastName`, and `User.contactEmail` for seeded `Comedor Central` staff per `data-model.md` in `backend/src/main/java/com/comedor/establishment/config/DevSeedInitializer.java`

### Shared Backend Infrastructure (Strict TDD)

- [X] T012 Create `ClockConfig` providing an injectable `java.time.Clock` bean per `research.md` in `backend/src/main/java/com/comedor/shared/config/ClockConfig.java`
- [X] T013 Write `TextNormalizerTest` verifying ASCII lowercase first-word token extraction (diacritics stripped, empty fallback) and establishment slugification per `research.md` and `data-model.md` (`Establishment.slug`) in `backend/src/test/java/com/comedor/shared/text/TextNormalizerTest.java`
- [X] T014 Update `TextNormalizer` with `normalizeNameToken` and `slugifyEstablishmentName` satisfying `T013` in `backend/src/main/java/com/comedor/shared/text/TextNormalizer.java`
- [X] T015 Write `TemporaryPasswordGeneratorTest` verifying generated passwords always satisfy `PasswordPolicy` (`>= 8` chars, `<= 72` bytes, letter + digit) and randomness in `backend/src/test/java/com/comedor/auth/service/TemporaryPasswordGeneratorTest.java`
- [X] T016 Implement `TemporaryPasswordGenerator` using `SecureRandom` satisfying `T015` in `backend/src/main/java/com/comedor/auth/service/TemporaryPasswordGenerator.java`
- [X] T017 Define `EmailSender` port interface (`sendStaffCredentials`) per `research.md` and Constitution Principle I in `backend/src/main/java/com/comedor/shared/email/EmailSender.java`
- [X] T018 Implement `SmtpEmailSender` (`@ConditionalOnBean(JavaMailSender.class)` / active SMTP adapter sending Spanish onboarding credentials email) in `backend/src/main/java/com/comedor/shared/email/SmtpEmailSender.java`
- [X] T019 Implement `LoggingFallbackEmailSender` (`@ConditionalOnMissingBean(EmailSender.class)` non-network fallback for tests/non-SMTP profiles) in `backend/src/main/java/com/comedor/shared/email/LoggingFallbackEmailSender.java`
- [X] T020 Update `GlobalExceptionHandler` to map `uk_users_staff_contact_email` constraint violations to `409 CONTACT_EMAIL_ALREADY_EXISTS` (`"Ya existe un empleado registrado con ese correo personal."`) per `contracts/api-v1.md` in `backend/src/main/java/com/comedor/shared/exception/GlobalExceptionHandler.java`

### Shared Frontend Session Sync & Base `/admin` Shell (Strict TDD + `impeccable`)

- [X] T021 Update TypeScript contracts adding `DayOfWeek`, `DailyOperatingHours`, `OperatingHoursResponse`, `UpdateOperatingHoursPayload`, `StaffMember`, `CreateStaffPayload`, `CreateStaffResponse`, and `UpdateStaffRolePayload` per `contracts/api-v1.md` in `frontend/src/api/types.ts`
- [X] T022 Update `apiClient.test.ts` to verify `patch` method and `forbiddenHandler` invocation on `403` responses (excluding public auth endpoints) per `contracts/frontend-routes.md` in `frontend/src/api/apiClient.test.ts`
- [X] T023 Update `apiClient.ts` adding `patch` helper and `setForbiddenHandler` / `403` interception satisfying `T022` in `frontend/src/api/apiClient.ts`
- [X] T024 Update `AuthContext.test.tsx` to verify `refreshStaffProfile`, immediate `updateSessionRole` updates, `403` handler sync against `GET /api/v1/staff/me`, and throttled `window` `focus` role revalidation per `contracts/frontend-routes.md` in `frontend/src/auth/AuthContext.test.tsx`
- [X] T025 Update `AuthContext.tsx` implementing live role synchronization (`refreshStaffProfile`, `updateSessionRole`, `forbiddenHandler`, `window` `focus` listener) satisfying `T024` in `frontend/src/auth/AuthContext.tsx`
- [X] T026 Read `.agent/skills/impeccable/reference/craft-floor.md` and write `AdminWorkspacePage.test.tsx` covering `TopBar`, collapsible sidebar navigation (`Personal y roles` / `Días y horarios` / upcoming Sprint 2–5 cues), establishment live `"Abierto"`/`"Cerrado"` status badge, Spanish copy, and zero emojis per `.impeccable/surfaces/frontend-src-admin-adminworkspacepage-tsx.md` in `frontend/src/admin/AdminWorkspacePage.test.tsx`
- [X] T027 Implement `AdminSidebarNav.tsx` (`Porcelana & Azul Real`, `@phosphor-icons/react`, accessible mobile/desktop rail) per `.impeccable/surfaces/frontend-src-admin-adminworkspacepage-tsx.md` in `frontend/src/admin/AdminSidebarNav.tsx`
- [X] T028 Implement `AdminWorkspacePage.tsx` (`Navegación Lateral + Matriz Operativa` base shell) satisfying `T026` in `frontend/src/admin/AdminWorkspacePage.tsx`
- [X] T029 Update `App.tsx` to route `/admin` and `/preview/admin` to `AdminWorkspacePage` while keeping `StaffLandingShell` intact for `/kitchen` and `/counter` per `contracts/frontend-routes.md` in `frontend/src/App.tsx`

**Checkpoint (Hito Fase 1 — Issue #17)**: Presentar reporte pedagógico en español resumiendo la base (`V3`, entidades, `ClockConfig`, `EmailSender`, `AuthContext` sync y shell `/admin` con `impeccable`), resultados de suites y commits atómicos (`ref #17`), esperando confirmación antes de iniciar `US1`.

---

## Phase 2: User Story 1 - Configure Establishment Operating Days and Hours (Priority: P1) 🎯 MVP

**Goal**: Enable authenticated `ADMIN` users to view and update their establishment's Monday–Sunday operating schedule (`Administrador 2.1.1`) with strict `openTime < closeTime` validation and `establishment_id` isolation, dynamically driving live `"Abierto"` / `"Cerrado"` status across Diner and Staff views.

**Independent Test**: Sign in as `ADMIN`, view the initialized Monday–Sunday schedule, attempt to save an invalid range (`closeTime <= openTime`), save a valid schedule, verify Diner `/api/v1/establishments` and Staff `/api/v1/staff/me` reflect live open/closed status at boundary times (`openTime` inclusive, `closeTime` exclusive) in `America/Argentina/Buenos_Aires`, and confirm cross-establishment isolation.

### Backend TDD (`[US1]`)

- [X] T030 [US1] Write `EstablishmentScheduleServiceTest` verifying 7-day retrieval, `openTime < closeTime` validation rejection, all-7-days-closed persistence, deterministic `Clock` evaluation in `America/Argentina/Buenos_Aires` (including 24/7, `openTime` inclusive, `closeTime` exclusive, and `enabled = false`), and `establishmentId` isolation in `backend/src/test/java/com/comedor/establishment/service/EstablishmentScheduleServiceTest.java`
- [X] T031 [US1] Create `DailyOperatingHoursDto` record per `contracts/api-v1.md` in `backend/src/main/java/com/comedor/establishment/dto/DailyOperatingHoursDto.java`
- [X] T032 [US1] Create `OperatingHoursDto` record per `contracts/api-v1.md` in `backend/src/main/java/com/comedor/establishment/dto/OperatingHoursDto.java`
- [X] T033 [US1] Create `UpdateOperatingHoursRequest` record per `contracts/api-v1.md` in `backend/src/main/java/com/comedor/establishment/dto/UpdateOperatingHoursRequest.java`
- [X] T034 [US1] Implement `EstablishmentScheduleService` (`getOperatingHours`, `updateOperatingHours`, `isOpenNow` using `EstablishmentOperatingHours.dayOfWeek`, `EstablishmentOperatingHours.open`, `EstablishmentOperatingHours.openTime`, `EstablishmentOperatingHours.closeTime`, `Establishment.timezone`, `Establishment.enabled`, and `Clock`) per `data-model.md` satisfying `T030` in `backend/src/main/java/com/comedor/establishment/service/EstablishmentScheduleService.java`
- [X] T035 [US1] Update `EstablishmentServiceTest` to verify Diner listing/selection reflects dynamic `EstablishmentScheduleService.isOpenNow` evaluation in `backend/src/test/java/com/comedor/establishment/service/EstablishmentServiceTest.java`
- [X] T036 [US1] Update `EstablishmentService` to compute `EstablishmentSummaryDto.open` dynamically via `EstablishmentScheduleService` satisfying `T035` in `backend/src/main/java/com/comedor/establishment/service/EstablishmentService.java`
- [X] T037 [US1] Update `DinerLoginServiceTest` to pass `EstablishmentScheduleService` and verify `DinerAuthService` evaluates active establishment `open` status dynamically in `backend/src/test/java/com/comedor/auth/service/DinerLoginServiceTest.java`
- [X] T038 [US1] Update `DinerRegistrationServiceTest` to pass `EstablishmentScheduleService` to `DinerAuthService` in `backend/src/test/java/com/comedor/auth/service/DinerRegistrationServiceTest.java`
- [X] T039 [US1] Update `DinerAuthService` to compute active establishment `open` status dynamically via `EstablishmentScheduleService` satisfying `T037`–`T038` in `backend/src/main/java/com/comedor/auth/service/DinerAuthService.java`
- [X] T040 [US1] Update `StaffAuthServiceTest` to pass `EstablishmentScheduleService` and verify `StaffAuthService` evaluates assigned establishment `open` status dynamically in `backend/src/test/java/com/comedor/auth/service/StaffAuthServiceTest.java`
- [X] T041 [US1] Update `StaffAuthService` to compute assigned establishment `open` status dynamically via `EstablishmentScheduleService` satisfying `T040` in `backend/src/main/java/com/comedor/auth/service/StaffAuthService.java`
- [X] T042 [US1] Write `AdminOperatingHoursIntegrationTest` covering `GET` and `PUT /api/v1/admin/establishment/operating-hours` (`ADMIN` 200, `400 VALIDATION_ERROR` on `closeTime <= openTime` or missing days/times, `403` for `CHEF`/`COUNTER_MANAGER`/`DINER`, and strict `establishmentId` scoping) in `backend/src/test/java/com/comedor/establishment/controller/AdminOperatingHoursIntegrationTest.java`
- [X] T043 [US1] Implement `AdminOperatingHoursController` exposing `GET` and `PUT /api/v1/admin/establishment/operating-hours` per `contracts/api-v1.md` satisfying `T042` in `backend/src/main/java/com/comedor/establishment/controller/AdminOperatingHoursController.java`

### Frontend TDD (`[US1]`)

- [X] T044 [US1] Write `OperatingHoursSection.test.tsx` verifying loading skeleton, Monday–Sunday toggle + `IBM Plex Mono` time inputs, client/server `closeTime <= openTime` Spanish inline errors, all-days-closed save, and live status badge refresh callback per `contracts/frontend-routes.md` in `frontend/src/admin/OperatingHoursSection.test.tsx`
- [X] T045 [US1] Implement `OperatingHoursSection.tsx` using `frontend/src/components/ui/` primitives (`SurfaceCard`, `PrimaryButton`, `StatusBadge`, `AlertBanner`) satisfying `T044` in `frontend/src/admin/OperatingHoursSection.tsx`
- [X] T046 [US1] Wire `OperatingHoursSection` into `AdminWorkspacePage.tsx` (syncing establishment live open/closed badge on save) in `frontend/src/admin/AdminWorkspacePage.tsx`

### Diner Live Schedule & Status Extension (`[US1]`)

- [X] T046b [US1] Extend `EstablishmentScheduleServiceTest` and `EstablishmentServiceTest` to verify `todayHours` and Monday–Sunday `operatingHours` in `EstablishmentSummaryDto`
- [X] T046c [US1] Update `EstablishmentSummaryDto`, `EstablishmentScheduleService`, `EstablishmentService`, `DinerAuthService`, `StaffAuthService`, and `EstablishmentIntegrationTest` to populate `todayHours` and `operatingHours`
- [X] T046d [US1] Update `EstablishmentSummary` TypeScript contract (`todayHours`, `operatingHours`) in `frontend/src/api/types.ts`
- [X] T046e [US1] Extend `AuthContext.test.tsx` verifying `refreshDinerProfile` (`GET /diner/me` and throttled `window` `focus` sync for `DINER`)
- [X] T046f [US1] Implement `refreshDinerProfile` and `DINER` focus synchronization in `frontend/src/auth/AuthContext.tsx`
- [X] T046g [US1] Extend `DinerHomePage.test.tsx` verifying live `refreshDinerProfile` status update on `/` mount without rendering schedule tables
- [X] T046h [US1] Wire `refreshDinerProfile` on mount in `frontend/src/establishments/DinerHomePage.tsx`
- [X] T046i [US1] Extend `EstablishmentSelectPage.test.tsx` verifying `Hoy: Abierto 24 hs` / `Hoy: HH:mm–HH:mm` / `Hoy: Cerrado`, expandable `Ver horarios` (`stopPropagation`), and `refetchOnWindowFocus`
- [X] T046j [US1] Implement today/weekly schedule display and `refetchOnWindowFocus: true` in `frontend/src/establishments/EstablishmentSelectPage.tsx`

**Checkpoint (Hito Fase 2 — `US1` — Issue #18)**: Presentar reporte pedagógico en español resumiendo la implementación completa de Horarios de Apertura y Cierre (`Administrador 2.1.1`), resultados de `./mvnw test` y `vitest run`, y commits atómicos (`ref #18`), esperando confirmación antes de iniciar `US2`.

---

## Phase 3: User Story 2 - Onboard New Staff Accounts with Generated Corporate Credentials (Priority: P1)

**Goal**: Enable authenticated `ADMIN` users to onboard new employees (`Administrador 3.1.1`) with `firstName`, `lastName`, `contactEmail`, and operational `role`, generating unique corporate login emails (`firstWord.lastWord@slug.com` with collision suffixes) and temporary passwords, dispatching credentials via `EmailSender` without rolling back on SMTP failure, displaying credentials once on screen, and leaving `contactEmail` free for Diner registration.

**Independent Test**: Create employees across `ADMIN`, `CHEF`, and `COUNTER_MANAGER`; create homonyms to verify numeric collision suffix (`2`, `3`); reject duplicate `contactEmail` (`409`); register the onboarded `contactEmail` separately on `/register` as `DINER`; simulate SMTP failure confirming account persistence + one-time credential UI + Spanish warning; and sign in on `/staff/login` with generated corporate email and temporary password.

### Backend TDD (`[US2]`)

- [X] T047 [US2] Write `AdminStaffServiceTest` covering employee creation (`User.firstName`, `User.lastName`, `User.contactEmail`, `User.email`, `User.role`, `User.establishmentId`), homonym collision suffixing (`2`, `3`), duplicate `contactEmail` rejection (`409`), `DINER` role rejection, `EmailSender` dispatch, and SMTP-failure resilience (`emailSent = false` without transaction rollback) in `backend/src/test/java/com/comedor/auth/service/AdminStaffServiceTest.java`
- [X] T048 [US2] Create `CreateStaffRequest` record enforcing `User.firstName` (max `80`), `User.lastName` (max `80`), and `User.contactEmail` (max `254`) bounds per `data-model.md` and `contracts/api-v1.md` in `backend/src/main/java/com/comedor/auth/dto/CreateStaffRequest.java`
- [ ] T049 [US2] Create `StaffMemberDto` record per `contracts/api-v1.md` in `backend/src/main/java/com/comedor/auth/dto/StaffMemberDto.java`
- [ ] T050 [US2] Create `StaffCreatedResponseDto` record per `contracts/api-v1.md` in `backend/src/main/java/com/comedor/auth/dto/StaffCreatedResponseDto.java`
- [ ] T051 [US2] Implement `AdminStaffService.createStaffMember` enforcing `User.firstName`, `User.lastName`, `User.contactEmail` (`uk_users_staff_contact_email`), `User.email` (`uk_users_email`), `User.passwordHash`, `User.role`, `User.establishmentId`, and `User.active` per `data-model.md` satisfying `T047` in `backend/src/main/java/com/comedor/auth/service/AdminStaffService.java`
- [ ] T052 [US2] Write `AdminStaffIntegrationTest` covering `POST /api/v1/admin/staff` (`201 Created`, duplicate `contactEmail` `409`, `DINER`/blank validation `400`, `403` for non-`ADMIN`, separate Diner `/api/v1/diner/auth/register` succeeding with same `contactEmail`, and `/api/v1/staff/auth/login` succeeding with generated corporate credentials) in `backend/src/test/java/com/comedor/auth/controller/AdminStaffIntegrationTest.java`
- [ ] T053 [US2] Implement `AdminStaffController` exposing `POST /api/v1/admin/staff` per `contracts/api-v1.md` satisfying `T052` in `backend/src/main/java/com/comedor/auth/controller/AdminStaffController.java`

### Frontend TDD (`[US2]`)

- [ ] T054 [US2] Write `StaffManagementSection.test.tsx` covering inline progressive onboarding panel (`Nombre`, `Apellido`, `Email personal`, `Rol inicial` without `DINER`), inline Spanish validation, duplicate-email error rendering, and `OneTimeCredentialsPanel` (corporate email + temporary password copy action, optional SMTP warning alert, and dismiss clearing plaintext password) in `frontend/src/admin/StaffManagementSection.test.tsx`
- [ ] T055 [US2] Implement `OneTimeCredentialsPanel.tsx` (`IBM Plex Mono` `tabular-nums`, copy button, SMTP warning banner, dismiss button) per `contracts/frontend-routes.md` in `frontend/src/admin/OneTimeCredentialsPanel.tsx`
- [ ] T056 [US2] Implement onboarding flow inside `StaffManagementSection.tsx` using `frontend/src/components/ui/` primitives satisfying `T054` in `frontend/src/admin/StaffManagementSection.tsx`
- [ ] T057 [US2] Wire `StaffManagementSection` into `AdminWorkspacePage.tsx` in `frontend/src/admin/AdminWorkspacePage.tsx`

**Checkpoint (Hito Fase 3 — `US2` — Issue #19)**: Presentar reporte pedagógico en español resumiendo el alta de empleados con email corporativo y compatibilidad con Comensal (`Administrador 3.1.1`), resultados de pruebas y commits atómicos (`ref #19`), esperando confirmación antes de iniciar `US3`.

---

## Phase 4: User Story 3 - View Establishment Staff and Modify Assigned Roles (Priority: P1)

**Goal**: Enable authenticated `ADMIN` users to view active staff of their establishment and change roles among `ADMIN`, `CHEF`, and `COUNTER_MANAGER` (`Administrador 3.1.2`), enforcing last-active-admin protection (`409 LAST_ADMIN_REQUIRED`), cross-establishment isolation, immediate backend RBAC enforcement, and live frontend session synchronization/redirection.

**Independent Test**: List staff scoped to caller's establishment; reject demoting the sole active `ADMIN` (`409`); promote a second `ADMIN` then demote self and verify immediate redirect to `/kitchen` or `/counter`; update another employee's role mid-session and confirm `403` / `focus` / reload triggers `/staff/me` sync and routes to their new view; and verify `404` when targeting staff in another establishment.

### Backend TDD (`[US3]`)

- [ ] T058 [US3] Expand `AdminStaffServiceTest` to verify establishment-scoped roster listing (`User.establishmentId`, `User.active`, `User.deletedAt`), role updates (`ADMIN`/`CHEF`/`COUNTER_MANAGER`), `DINER` rejection, last-active-admin protection (`409 LAST_ADMIN_REQUIRED` for self and peer demotion), and cross-establishment `404` isolation in `backend/src/test/java/com/comedor/auth/service/AdminStaffServiceTest.java`
- [ ] T059 [US3] Create `UpdateStaffRoleRequest` DTO per `contracts/api-v1.md` in `backend/src/main/java/com/comedor/auth/dto/UpdateStaffRoleRequest.java`
- [ ] T060 [US3] Implement `AdminStaffService.listActiveStaff` and `AdminStaffService.updateStaffRole` with transactional last-admin check (`User.role`, `User.establishmentId`, `User.active`, `User.deletedAt`) per `data-model.md` satisfying `T058` in `backend/src/main/java/com/comedor/auth/service/AdminStaffService.java`
- [ ] T061 [US3] Expand `AdminStaffIntegrationTest` covering `GET /api/v1/admin/staff`, `PATCH /api/v1/admin/staff/{staffId}/role`, `409 LAST_ADMIN_REQUIRED`, `404` cross-establishment isolation, and immediate backend RBAC enforcement on subsequent requests (e.g., demoted `ADMIN` blocked from `/api/v1/admin/**` and permitted on new role endpoint) in `backend/src/test/java/com/comedor/auth/controller/AdminStaffIntegrationTest.java`
- [ ] T062 [US3] Add `GET /api/v1/admin/staff` and `PATCH /api/v1/admin/staff/{staffId}/role` endpoints in `AdminStaffController` per `contracts/api-v1.md` satisfying `T061` in `backend/src/main/java/com/comedor/auth/controller/AdminStaffController.java`

### Frontend TDD (`[US3]`)

- [ ] T063 [US3] Expand `StaffManagementSection.test.tsx` to verify staff roster table rendering (loading skeleton, empty/single-admin guidance, corporate/personal emails, Spanish role labels), inline role change mutation, `409` last-admin Spanish error banner, and self-demotion session role update trigger in `frontend/src/admin/StaffManagementSection.test.tsx`
- [ ] T064 [US3] Implement active staff roster table and inline role selector (`Administrador`, `Chef`, `Encargado de mostrador`) with `409` error feedback and self-role sync in `frontend/src/admin/StaffManagementSection.tsx` satisfying `T063`
- [ ] T065 [US3] Expand `RouteGuards.test.tsx` and `AdminWorkspacePage.test.tsx` to verify live mid-session redirection when a self-demoted `ADMIN` becomes `CHEF`/`COUNTER_MANAGER` and when a `403` or `window` `focus` event syncs an updated role from `/api/v1/staff/me` without redirect loops in `frontend/src/routes/RouteGuards.test.tsx`

**Checkpoint (Hito Fase 4 — `US3` — Issue #20)**: Presentar reporte pedagógico en español resumiendo la gestión de roles, protección del último administrador y sincronización en vivo (`Administrador 3.1.2`), resultados de pruebas y commits atómicos (`ref #20`), esperando confirmación antes de iniciar Fase 5.

---

## Phase 5: Polish, `impeccable` Closeout & Cross-Cutting Verification

**Purpose**: Verify full compliance with `impeccable` (**Porcelana & Azul Real**, `DESIGN.md`, `craft-floor.md`), repository code formatting conventions, full automated test suites, and end-to-end validation against Docker Compose + Mailpit.

- [ ] T066 Run `.agent/skills/impeccable/scripts/impeccable detect --json` on modified `frontend/src/**` targets and resolve any mechanical findings in `frontend/src/admin/AdminWorkspacePage.tsx`
- [ ] T067 Execute `impeccable` closeout reviews (`critique`, `audit`, and `polish`) against `DESIGN.md`, `.agent/skills/impeccable/reference/craft-floor.md`, and `.impeccable/surfaces/frontend-src-admin-adminworkspacepage-tsx.md` in `frontend/src/admin/AdminWorkspacePage.tsx`
- [ ] T068 Audit all modified `backend/` and `frontend/` files for formatting and language rules (`//` single-line English comments only in Java/TS/TSX, `--` in SQL, zero CSS comments, 4-space Java / 2-space TS/CSS indentation, zero emojis, Spanish-only UI/email copy) in `specs/003-admin-staff-hours/quickstart.md`
- [ ] T069 Run full backend suite (`./mvnw -B test` in `backend/`) and full frontend test + production build (`npm test -- --run && npm run build` in `frontend/`) verifying 100% pass rate in `specs/003-admin-staff-hours/quickstart.md`
- [ ] T070 Execute end-to-end manual/verification scenarios (weekly schedule boundaries, onboarding + Mailpit inbox check, Diner registration compatibility, last-admin protection, and live role redirection) per `specs/003-admin-staff-hours/quickstart.md`

**Checkpoint (Hito Final — Fase 5 — Issue #21)**: Presentar reporte final consolidado en español con resultados de `impeccable` (`detect`, `critique`, `audit`, `polish`), suites completas (`./mvnw -B test`, `vitest run`, `vite build`) y validación E2E antes de integrar `spec-003-admin-staff-hours` a `main` (`ref #21`).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Foundational)**: Extends Feature 001–002 monorepo (`V3` Flyway migration, `ClockConfig`, `TextNormalizer`, `TemporaryPasswordGenerator`, `EmailSender`, `AuthContext` sync, base `AdminWorkspacePage` shell). BLOCKS Phases 2–4.
- **Phase 2 (`US1` — Operating Hours)**: Depends on Phase 1. Delivers independently testable `Administrador 2.1.1` MVP slice.
- **Phase 3 (`US2` — Employee Onboarding)**: Depends on Phase 1 (`V3`, `TextNormalizer`, `TemporaryPasswordGenerator`, `EmailSender`, `AdminWorkspacePage`). Independent of `US1` schedule editing.
- **Phase 4 (`US3` — Staff Roster & Roles)**: Depends on Phase 1 (`V3`, `AuthContext` sync, `AdminWorkspacePage`) and integrates smoothly with the `StaffManagementSection` created in Phase 3 (`US2`).
- **Phase 5 (Polish & `impeccable` Closeout)**: Depends on Phases 2–4 completion.

### Strict Sequential Execution Rule (Constitution Principle VII)

- **No parallel execution**: `[P]` markers are intentionally omitted.
- Execute tasks `T001` through `T070` strictly sequentially in Red -> Green TDD order, creating 1:1 atomic Git commits per task referencing the corresponding phase/story GitHub Issue.

---

## Implementation Strategy

### Incremental Vertical Delivery Roadmap

1. **Phase 1 (Foundational)** -> Schema `V3`, shared backend utilities (`Clock`, normalization, temp passwords, Mailpit `EmailSender`), frontend sync infrastructure, and `/admin` `impeccable` shell.
2. **Phase 2 (`US1` — MVP Slice)** -> Weekly Monday–Sunday operating hours configuration (`Administrador 2.1.1`) dynamically driving live open/closed status.
3. **Phase 3 (`US2`)** -> Employee onboarding with generated corporate login emails, temporary passwords, Mailpit notification, and Diner personal-email compatibility (`Administrador 3.1.1`).
4. **Phase 4 (`US3`)** -> Active staff roster, role changes with last-admin protection, and live mid-session view synchronization (`Administrador 3.1.2`).
5. **Phase 5 (Polish & Verification)** -> `impeccable` closeout (`detect`, `critique`, `audit`, `polish`), formatting audit, full test/build verification, and `quickstart.md` E2E run.
