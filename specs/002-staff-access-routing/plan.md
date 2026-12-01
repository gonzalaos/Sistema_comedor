# Implementation Plan: Staff Portal Authentication and Role-Based View Routing

**Branch**: `spec-002-staff-access-routing` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-staff-access-routing/spec.md`

## Summary

Feature `002-staff-access-routing` delivers Sprint 1 Module 2 of **Sistema Comedor** (`Chef 1.1.1`, `Chef 1.3.1`, `Encargado 1.1.1`, `Encargado 1.3.1`, and `Administrador 1.1.1`) on top of the existing Feature 001 monorepo (`backend/` and `frontend/`). On the backend, Flyway migration `V2` adds `users.establishment_id` with a role check constraint ensuring every `ADMIN`, `CHEF`, and `COUNTER_MANAGER` belongs to an establishment; `JwtService`, `AuthenticatedUser`, and `JwtAuthenticationFilter` embed and validate `establishmentId` plus active user/establishment status on every protected request; `StaffAuthController` and `StaffContextController` expose `POST /api/v1/staff/auth/login`, `GET /api/v1/staff/me`, and role-exclusive endpoints (`/api/v1/admin/context`, `/api/v1/kitchen/context`, `/api/v1/counter/context`) enforcing strict `401`/`403` RBAC. On the frontend, `AuthContext`, `apiClient`, and `RouteGuards` generalize to a unified active session supporting both portals without redirect loops, delivering `StaffLoginPage` (`/staff/login`) and minimal operational landing shells (`/admin`, `/kitchen`, `/counter`) governed by `design-taste-frontend-v1` and strict Test-First (TDD).

## Technical Context

**Language/Version**: Java 21 LTS, TypeScript 5.7, PostgreSQL 16
**Primary Dependencies**: Spring Boot 3.4.0 (Web, Security, Data JPA, Validation), Flyway, JJWT `0.12.6`, Maven Wrapper (`./mvnw`); React 19, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), `react-router-dom` v7, `@tanstack/react-query` v5, `@phosphor-icons/react`
**Storage**: PostgreSQL 16 (`ddl-auto=validate` with Flyway `V1` + new `V2__add_staff_establishment_assignment.sql`)
**Testing**: Backend: JUnit 5, Mockito, Spring Boot Test + MockMvc, Testcontainers (`postgres:16-alpine`); Frontend: Vitest 3, React Testing Library, User Event
**Target Platform**: Linux/Docker local dev (`backend` on `:8080`, `frontend` on `:5173`, `postgres` on `:5432`) and GitHub Actions `ubuntu-latest` CI
**Project Type**: Monorepo web application (`backend/` REST API + `frontend/` SPA)
**Performance Goals**: `< 15s` staff sign-in to authorized role view (`SC-001`); instant client-side route guard redirects with zero loops (`SC-003`)
**Constraints**: Spanish-only UI/validation/error copy; English-only identifiers, DTOs, endpoints, tests, commits, and single-line comments (`//` in Java/TS without `/* */` or `/** */`, `--` in SQL, no CSS comments); 4-space Java / 2-space TS/CSS indentation; zero perpetual distracting animations on Staff operational views
**Scale/Scope**: Sprint 1 Module 2 (5 user stories across 3 staff roles + dual-portal isolation + minimal landing shells)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Modular Layered Monorepo & Decoupled Integrations**: PASS. `Controller -> Service -> Repository + DTOs` enforced; JPA `@Entity` classes are never exposed directly in API payloads; package-by-feature (`auth`, `establishment`, `shared.security`) preserved.
- **II. Strict Test-First (TDD) (NON-NEGOTIABLE)**: PASS. Every backend service, security filter, controller, and frontend component/guard task will follow Red-Green-Refactor (test file written first and verified failing before production code).
- **III. Strict RBAC, Dual Access Portals & Multi-Establishment Isolation**: PASS. Separate `/staff/login` (no self-registration, rejects `DINER`) and `/login` (rejects Staff); JWT carries `role` and `establishmentId`; `SecurityConfig` and `JwtAuthenticationFilter` enforce 1:1 role access (`ADMIN`, `CHEF`, `COUNTER_MANAGER`, `DINER`) and active user/establishment status; client `RouteGuards` redirect cross-role/cross-portal visits cleanly.
- **IV. Transactional Integrity, Stock Atomicity & Order State Machine**: N/A for Module 2 (no stock/order mutations in auth/routing).
- **V. Real-Time Synchronization & External Fault Resilience**: N/A for Module 2 (STOMP queues begin in Sprints 3–4; email recovery in Sprint 5).
- **VI. Frontend Design Governance (`design-taste-frontend-v1`)**: PASS. Staff Portal operational light aesthetic (`#FAF9F6` / `#FFFFFF`, `#18181B`, `#B45309`), `Outfit` + `Plus Jakarta Sans` (`Inter` banned), `@phosphor-icons/react` exclusively (zero emojis), `min-h-[100dvh]`, zero perpetual animations on `/admin`, `/kitchen`, `/counter`, and Section 10 pre-flight verification.
- **VII. Autonomous Vertical Slice & Milestone TDD Workflow**: PASS. Sequential TDD execution, 1:1 atomic Git commits referencing GitHub Issues, milestone reporting in Spanish.

*Post-Design Re-Check*: All Phase 1 artifacts (`data-model.md`, `contracts/api-v1.md`, `contracts/frontend-routes.md`, `quickstart.md`) adhere to Principles I–VII without exceptions.

## Project Structure

### Documentation (this feature)

```text
specs/002-staff-access-routing/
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

### Source Code (repository root — extending Feature 001)

```text
backend/
└── src/
    ├── main/
    │   ├── java/com/comedor/
    │   │   ├── auth/
    │   │   │   ├── controller/
    │   │   │   │   ├── DinerAuthController.java
    │   │   │   │   ├── StaffAuthController.java          # NEW
    │   │   │   │   └── StaffContextController.java       # NEW
    │   │   │   ├── dto/
    │   │   │   │   ├── StaffAuthResponseDto.java         # NEW
    │   │   │   │   ├── StaffLoginRequest.java            # NEW
    │   │   │   │   └── StaffProfileDto.java              # NEW
    │   │   │   ├── model/
    │   │   │   │   └── User.java                         # UPDATED (establishmentId)
    │   │   │   └── service/
    │   │   │       └── StaffAuthService.java             # NEW
    │   │   ├── establishment/
    │   │   │   └── config/
    │   │   │       └── DevSeedInitializer.java           # UPDATED (ADMIN, CHEF, COUNTER_MANAGER)
    │   │   └── shared/security/
    │   │       ├── AuthenticatedUser.java                # UPDATED (establishmentId)
    │   │       ├── JwtAuthenticationFilter.java          # UPDATED (Staff establishment check)
    │   │       ├── JwtService.java                       # UPDATED (establishmentId claim)
    │   │       └── SecurityConfig.java                   # UPDATED (Staff/Admin/Kitchen/Counter RBAC)
    │   └── resources/db/migration/
    │       └── V2__add_staff_establishment_assignment.sql # NEW
    └── test/java/com/comedor/
        ├── auth/
        │   ├── controller/
        │   │   ├── StaffAuthIntegrationTest.java         # NEW
        │   │   └── StaffRbacIntegrationTest.java         # NEW
        │   └── service/
        │       └── StaffAuthServiceTest.java             # NEW
        └── shared/security/
            ├── JwtAuthenticationFilterTest.java          # UPDATED
            └── JwtServiceTest.java                       # UPDATED

frontend/
└── src/
    ├── api/
    │   ├── apiClient.ts                                  # UPDATED (/staff/auth/login public)
    │   ├── apiClient.test.ts                             # UPDATED
    │   └── types.ts                                      # UPDATED (StaffProfile, StaffAuthResponse)
    ├── auth/
    │   ├── AuthContext.tsx                               # UPDATED (unified session + home route helper)
    │   ├── AuthContext.test.tsx                          # UPDATED
    │   ├── LoginPage.tsx                                 # UPDATED (subtle link to /staff/login)
    │   ├── StaffLoginPage.tsx                            # NEW
    │   └── StaffLoginPage.test.tsx                       # NEW
    ├── routes/
    │   ├── RouteGuards.tsx                               # UPDATED (PublicOnlyRoute + RequireStaffRole)
    │   └── RouteGuards.test.tsx                          # UPDATED
    ├── staff/
    │   ├── StaffLandingShell.tsx                         # NEW (operational /admin, /kitchen, /counter)
    │   └── StaffLandingShell.test.tsx                    # NEW
    └── App.tsx                                           # UPDATED (/staff/login, /admin, /kitchen, /counter)
```

**Structure Decision**: Extends the existing `backend/` and `frontend/` monorepo established in Feature 001, keeping `auth`, `establishment`, and `shared.security` modular packages on the backend and feature-grouped modules (`api`, `auth`, `routes`, `staff`) on the frontend.

## Complexity Tracking

No Constitution violations or unjustified complexity deviations.
