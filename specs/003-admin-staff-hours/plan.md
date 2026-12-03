# Implementation Plan: Admin Staff Management and Establishment Operating Hours

**Branch**: `spec-003-admin-staff-hours` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/003-admin-staff-hours/spec.md`

## Summary

Feature `003-admin-staff-hours` delivers Sprint 1 Module 3 of **Sistema Comedor** (`Administrador 2.1.1`, `3.1.1`, and `3.1.2`) on top of the Feature 001–002 modular monolith. On the backend, Flyway migration `V3` extends `establishments` (`slug`, fixed `timezone` `'America/Argentina/Buenos_Aires'`), adds `establishment_operating_hours` (`MONDAY`–`SUNDAY`, backfilling previously open venues 24/7 and closed venues closed), and extends `users` (`first_name`, `last_name`, `contact_email` unique across staff and separate from `users.email`). `EstablishmentScheduleService` evaluates live `open` status deterministically using an injected `Clock` bean across Diner and Staff establishment summaries, while `AdminStaffService` provisions employees with normalized corporate login emails (`<firstWord>.<lastWord>@<slug>.com`), temporary passwords satisfying `PasswordPolicy`, decoupled `EmailSender` SMTP delivery (Mailpit in `dev`, fail-safe logging without rollback on error), one-time credential return, and transactional last-admin protection on role changes. On the frontend, `apiClient` and `AuthContext` add lightweight mid-session role synchronization (`403` interception, `window` focus revalidation, and immediate self-demotion refresh against `GET /api/v1/staff/me`), and `/admin` replaces the Module 2 placeholder with `AdminWorkspacePage` shaped through `impeccable` (**Porcelana & Azul Real**, *Navegación Lateral + Matriz Operativa*, `.impeccable/surfaces/frontend-src-admin-adminworkspacepage-tsx.md`) under strict Red-Green-Refactor TDD.

## Technical Context

**Language/Version**: Java 21 LTS, TypeScript 5.7, PostgreSQL 16
**Primary Dependencies**: Spring Boot 3.4.0 (`web`, `security`, `data-jpa`, `validation`, `mail`), Flyway, JJWT `0.12.6`, Maven Wrapper (`./mvnw`); React 19, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), `react-router-dom` v7, `@tanstack/react-query` v5, `@phosphor-icons/react`
**Storage**: PostgreSQL 16 (`ddl-auto=validate` with Flyway `V1`, `V2`, and `V3__admin_staff_and_operating_hours.sql`)
**Testing**: Backend: JUnit 5, Mockito, Spring Boot Test + MockMvc, Testcontainers (`postgres:16-alpine`); Frontend: Vitest 3, React Testing Library, User Event
**Target Platform**: Linux/Docker local dev (`backend` on `:8080`, `frontend` on `:5173`, `postgres` on `:5432`, `mailpit` on `:1025` / `:8025`) and GitHub Actions `ubuntu-latest` CI
**Project Type**: Monorepo web application (`backend/` REST API + `frontend/` SPA)
**Performance Goals**: `< 60s` to configure and save weekly schedule (`SC-001`), `< 30s` to onboard an employee (`SC-002`), deterministic time-independent evaluation via injected `Clock`, zero redirect loops on live role changes (`SC-005`)
**Constraints**: Spanish-only UI, email copy, and validation/error messages; English-only identifiers, DTOs, endpoints, tests, commits, and single-line comments (`//` in Java/TS/TSX without `/* */` or `/** */`, `--` in SQL, no CSS comments); 4-space Java / 2-space TS/CSS indentation; zero emojis; zero perpetual animations on `/admin`
**Scale/Scope**: Sprint 1 Module 3 (`Administrador 2.1.1`, `3.1.1`, `3.1.2`); excludes employee suspension (`3.1.3`), payment methods (`2.1.2`), and branding (`2.2.1`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Modular Layered Monorepo & Decoupled Integrations**: PASS. `Controller -> Service -> Repository + DTOs` strictly enforced; JPA `@Entity` classes (`Establishment`, `EstablishmentOperatingHours`, `User`) never exposed directly; SMTP mail decoupled behind explicit `EmailSender` port interface with test/no-op stubbing.
- **II. Strict Test-First (TDD) (NON-NEGOTIABLE)**: PASS. Every domain helper (`TextNormalizer`, `OperatingHoursEvaluator`), service (`EstablishmentScheduleService`, `AdminStaffService`), controller/integration suite, `AuthContext`/`apiClient` update, and `/admin` UI component follows Red-Green-Refactor (test written first and verified failing before production code).
- **III. Strict RBAC, Dual Access Portals & Multi-Establishment Isolation**: PASS. `/api/v1/admin/**` requires `ROLE_ADMIN`; every query and mutation scopes strictly by `AuthenticatedUser.establishmentId`; `contactEmail` stays separate from `users.email` so employees can register separately as `DINER`; `DINER` role cannot be assigned via staff onboarding/role-update; last active `ADMIN` cannot be demoted.
- **IV. Transactional Integrity, Stock Atomicity & Order State Machine**: N/A for inventory/orders (handled in Sprints 2–4); staff creation and last-admin role checks run inside ACID `@Transactional` boundaries.
- **V. Real-Time Synchronization & External Fault Resilience**: PASS (scoped to Sprint 1). Outbound onboarding email failures are caught and logged without rolling back persisted accounts, returning `emailWarning` alongside one-time on-screen credentials (persistent retry queue deferred to Sprint 4 per `spec.md` Clarifications; STOMP queues deferred to Sprints 3–4 per `Cronograma.md`, using lightweight `403` + `window` focus + `/staff/me` sync in Sprint 1).
- **VI. Frontend Design Governance (`impeccable` — Porcelana & Azul Real)**: PASS. Surface brief locked via `impeccable shape` + `concept-seed` at [.impeccable/surfaces/frontend-src-admin-adminworkspacepage-tsx.md](../../.impeccable/surfaces/frontend-src-admin-adminworkspacepage-tsx.md) (*Navegación Lateral + Matriz Operativa*, `seed:3fc60649a1b3f193`); adheres to `DESIGN.md`, `frontend/src/components/ui/`, `@phosphor-icons/react`, `DM Sans` + `IBM Plex Mono`, `min-h-[100dvh]`, zero emojis, `craft-floor.md`, `impeccable detect`, `critique`, `audit`, and `polish`.
- **VII. Autonomous Vertical Slice & Milestone TDD Workflow**: PASS. Sequential TDD execution, 1:1 atomic Git commits referencing GitHub Issues, milestone reporting in Spanish.

*Post-Design Re-Check*: All Phase 1 artifacts (`research.md`, `data-model.md`, `contracts/api-v1.md`, `contracts/frontend-routes.md`, `quickstart.md`) adhere to Constitution v1.3.0 Principles I–VII with zero exceptions.

## Project Structure

### Documentation (this feature)

```text
specs/003-admin-staff-hours/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/
│   └── requirements.md
└── contracts/
    ├── api-v1.md
    └── frontend-routes.md
```

### Source Code (repository root — extending Features 001 & 002)

```text
backend/
├── pom.xml                                                                  # UPDATED (spring-boot-starter-mail)
└── src/
    ├── main/
    │   ├── java/com/comedor/
    │   │   ├── auth/
    │   │   │   ├── controller/
    │   │   │   │   ├── AdminStaffController.java                            # NEW
    │   │   │   │   └── StaffContextController.java
    │   │   │   ├── dto/
    │   │   │   │   ├── CreateStaffRequest.java                              # NEW
    │   │   │   │   ├── StaffCreatedResponseDto.java                         # NEW
    │   │   │   │   ├── StaffMemberDto.java                                  # NEW
    │   │   │   │   └── UpdateStaffRoleRequest.java                          # NEW
    │   │   │   ├── model/
    │   │   │   │   └── User.java                                            # UPDATED (firstName, lastName, contactEmail)
    │   │   │   ├── repository/
    │   │   │   │   └── UserRepository.java                                  # UPDATED (staff queries, admin count, contactEmail check)
    │   │   │   └── service/
    │   │   │       ├── AdminStaffService.java                               # NEW
    │   │   │       ├── DinerAuthService.java                                # UPDATED (dynamic open evaluation)
    │   │   │       ├── StaffAuthService.java                                # UPDATED (dynamic open evaluation)
    │   │   │       └── TemporaryPasswordGenerator.java                      # NEW
    │   │   ├── establishment/
    │   │   │   ├── config/
    │   │   │   │   └── DevSeedInitializer.java                              # UPDATED (slug, default hours, staff names)
    │   │   │   ├── controller/
    │   │   │   │   ├── AdminOperatingHoursController.java                   # NEW
    │   │   │   │   └── EstablishmentController.java
    │   │   │   ├── dto/
    │   │   │   │   ├── DailyOperatingHoursDto.java                          # NEW
    │   │   │   │   ├── OperatingHoursDto.java                               # NEW
    │   │   │   │   └── UpdateOperatingHoursRequest.java                     # NEW
    │   │   │   ├── model/
    │   │   │   │   ├── Establishment.java                                   # UPDATED (slug, timezone)
    │   │   │   │   └── EstablishmentOperatingHours.java                     # NEW
    │   │   │   ├── repository/
    │   │   │   │   ├── EstablishmentOperatingHoursRepository.java           # NEW
    │   │   │   │   └── EstablishmentRepository.java                         # UPDATED (slug lookup, lock if needed)
    │   │   │   └── service/
    │   │   │       ├── EstablishmentScheduleService.java                    # NEW (CRUD + dynamic open evaluation)
    │   │   │       └── EstablishmentService.java                            # UPDATED (use dynamic open evaluation)
    │   │   └── shared/
    │   │       ├── config/
    │   │       │   └── ClockConfig.java                                     # NEW (Clock bean)
    │   │       ├── email/
    │   │       │   ├── EmailSender.java                                     # NEW (port interface)
    │   │       │   ├── LoggingFallbackEmailSender.java                      # NEW (non-SMTP fallback)
    │   │       │   └── SmtpEmailSender.java                                 # NEW (JavaMailSender adapter)
    │   │       ├── exception/
    │   │       │   └── GlobalExceptionHandler.java                          # UPDATED (uk_users_staff_contact_email mapping)
    │   │       └── text/
    │   │           └── TextNormalizer.java                                  # UPDATED (first-word token & slug helpers)
    │   └── resources/
    │       ├── application.yml                                              # UPDATED (mail defaults)
    │       ├── application-dev.yml                                          # UPDATED (Mailpit localhost:1025)
    │       └── db/migration/
    │           └── V3__admin_staff_and_operating_hours.sql                  # NEW
    └── test/java/com/comedor/
        ├── auth/
        │   ├── controller/
        │   │   └── AdminStaffIntegrationTest.java                           # NEW
        │   └── service/
        │       ├── AdminStaffServiceTest.java                               # NEW
        │       ├── DinerLoginServiceTest.java                               # UPDATED (dynamic open status)
        │       ├── DinerRegistrationServiceTest.java                        # UPDATED (dynamic open status)
        │       ├── StaffAuthServiceTest.java                                # UPDATED (dynamic open status)
        │       └── TemporaryPasswordGeneratorTest.java                      # NEW
        ├── establishment/
        │   ├── controller/
        │   │   └── AdminOperatingHoursIntegrationTest.java                  # NEW
        │   └── service/
        │       ├── EstablishmentScheduleServiceTest.java                    # NEW
        │       └── EstablishmentServiceTest.java                            # UPDATED
        └── shared/text/
            └── TextNormalizerTest.java                                      # NEW

frontend/
└── src/
    ├── App.tsx                                                              # UPDATED (/admin & /preview/admin -> AdminWorkspacePage)
    ├── api/
    │   ├── apiClient.ts                                                     # UPDATED (patch method + forbiddenHandler)
    │   ├── apiClient.test.ts                                                # UPDATED
    │   └── types.ts                                                         # UPDATED (StaffMember, OperatingHours, DaySchedule)
    ├── auth/
    │   ├── AuthContext.tsx                                                  # UPDATED (forbidden/focus/self-role sync)
    │   └── AuthContext.test.tsx                                             # UPDATED
    ├── admin/
    │   ├── AdminWorkspacePage.tsx                                           # NEW
    │   ├── AdminWorkspacePage.test.tsx                                      # NEW
    │   ├── AdminSidebarNav.tsx                                              # NEW
    │   ├── StaffManagementSection.tsx                                       # NEW
    │   ├── StaffManagementSection.test.tsx                                  # NEW
    │   ├── OneTimeCredentialsPanel.tsx                                      # NEW
    │   ├── OperatingHoursSection.tsx                                        # NEW
    │   └── OperatingHoursSection.test.tsx                                   # NEW
    └── routes/
        └── RouteGuards.test.tsx                                             # UPDATED (mid-session role redirect coverage)
```

**Structure Decision**: Extends the existing `backend/` (`auth`, `establishment`, `shared`) modular monolith and `frontend/src/` SPA layout, keeping `StaffLandingShell` intact for `/kitchen` and `/counter` while giving `/admin` a dedicated `frontend/src/admin/` module designed via `impeccable`.

## Complexity Tracking

> No Constitution violations or exceptions required.
