# Implementation Plan: Diner Access and Establishment Selection

**Branch**: `spec-001-diner-access-establishment` | **Date**: 2026-11-29
**Spec**: [spec.md](./spec.md)

**Input**: Feature specification from
`/specs/001-diner-access-establishment/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its
definition describes the execution workflow.

## Summary

Feature `001-diner-access-establishment` delivers the first implementable
vertical slice of **Sistema Comedor** (Diner stories `1.1.1`, `1.2.1`, and
`1.5.1`) alongside the initial greenfield monorepo bootstrap
(`docker-compose.yml`, `backend/`, and `frontend/`). The backend exposes
stateless JWT authentication for the Diner Portal (`Authorization: Bearer`),
global normalized email uniqueness across all roles, uniform HTTP `401`
rejection for staff or invalid accounts, Flyway-managed PostgreSQL persistence
(`establishments` and `users`), and server-persisted active establishment
selection with NFD accent-insensitive search and `"Abierto"` / `"Cerrado"`
badges. The React + Vite + TypeScript SPA uses `react-router-dom`,
`@tanstack/react-query`, Tailwind CSS v4, `@phosphor-icons/react`, and
`framer-motion` governed by `design-taste-frontend-v1` (Diner Portal warm
editorial light aesthetic), with strict Test-First (TDD) coverage across
unit, Testcontainers integration, and React Testing Library suites.

## Technical Context

**Language/Version**: Java 21 LTS (`openjdk 21.0.13` verified), TypeScript 5.x
(Node `v26.12.0` verified), PostgreSQL 16
**Primary Dependencies**: Spring Boot 3.4.x (Web, Spring Security, Spring Data
JPA, Bean Validation), Flyway, JJWT (`io.jsonwebtoken`), Maven Wrapper
(`./mvnw`); React 19, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`),
`react-router-dom` v7, `@tanstack/react-query` v5, `@phosphor-icons/react`,
`framer-motion`
**Storage**: PostgreSQL 16 (Docker Compose locally; `ddl-auto=validate` with
Flyway `V1__init_diner_access.sql`)
**Testing**: Backend: JUnit 5, Mockito, Spring Boot Test + MockMvc,
Testcontainers (`PostgreSQLContainer`); Frontend: Vitest, React Testing Library,
User Event, MSW or typed mock API client
**Target Platform**: Linux/Docker local dev (`backend` JVM on port `8080`,
`frontend` Vite SPA on port `5173`, `PostgreSQL` on `5432`, `Mailpit` on
`1025`/`8025`) targeting modern desktop and mobile browsers (`>= 320px`)
**Project Type**: Monorepo web application (`backend/` REST API + `frontend/`
SPA)
**Performance Goals**: Instantaneous client-side filtering as diner types
(`SC-004`), `< 60s` registration-to-selection user journey (`SC-001`),
deterministic server API validation with single-query venue listing
**Constraints**: Strict Spanish UI/error/validation messaging; English-only
code, DTOs, SQL, endpoints, tests, commits, and single-line comments (`//` in
Java/TS without `/* */` or `/** */`, `--` in SQL); 4-space Java / 2-space TS/CSS
indentation; global `mvn` absent in `PATH` (use `./mvnw` in `backend/`); use
`npm` for `frontend/` dependencies and Vitest execution
**Scale/Scope**: Sprint 1 foundation for a 6-sprint, 71-story MVP; `001` covers
Diner registration, Diner sign-in/sign-out, and Diner establishment search,
selection, switching, and deactivated-venue recovery

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Pre-Design & Post-Design Gate Evaluation

<!-- markdownlint-disable MD013 -->

| Principle / Constraint | Compliance Status | Plan Alignment |
| :--- | :--- | :--- |
| **I. Modular Layered Monorepo** | PASS | Monorepo `backend/` + `frontend/`; backend package-by-feature (`auth`, `establishment`, `shared`); `Controller -> Service -> Repository + DTOs` (no exposed JPA entities) |
| **II. Strict Test-First (TDD)** | PASS | Mandatory Red -> Green -> Refactor test matrix across JUnit 5 unit, Testcontainers API/DB integration, and Vitest + RTL behavior tests |
| **III. Strict RBAC & Dual Portals** | PASS | Diner Portal isolated to `DINER`; Staff roles (`CHEF`, `COUNTER_MANAGER`, `ADMIN`) blocked with uniform HTTP `401` on `/api/v1/diner/auth/login` |
| **IV. Transactional Integrity & Soft Lifecycle** | PASS | Global normalized email uniqueness constraint; `users.active`/`deleted_at` and `establishments.enabled` columns included; stale deactivated venue cleared atomically |
| **V. Real-Time & Fault Resilience** | N/A (Deferred to Sprints 4–5) | No WebSocket/STOMP or receipt emails in `001`; Mailpit provisioned in `docker-compose.yml` for upcoming sprints |
| **VI. Frontend Design Governance** | PASS | Applies `design-taste-frontend-v1` adapted to Vite SPA (no Next.js/RSC); warm editorial Diner Portal theme (`Outfit`, `#FAF9F6`, `#B45309`, `@phosphor-icons/react`, zero emojis) |
| **VII. Autonomous Milestone Workflow** | PASS (Enforced at Task/Impl Phase) | Implementation executes TDD tasks sequentially across vertical slices/phases with atomic commits, pausing for confirmation and consolidated reporting at phase/story milestones |
| **Language & Code Style** | PASS | English code/SQL/tests/docs + `//` (Java/TS) / `--` (SQL) single-line comments; Spanish UI copy and API error messages; Flyway SQL migrations (`ddl-auto=validate`) |

<!-- markdownlint-enable MD013 -->

*Post-Design Re-check*: All Phase 0 (`research.md`) and Phase 1
(`data-model.md`, `contracts/api-v1.md`, `contracts/frontend-routes.md`,
`quickstart.md`) artifacts pass every gate with **zero violations**.

## Project Structure

### Documentation (this feature)

```text
specs/001-diner-access-establishment/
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

### Source Code (repository root)

```text
docker-compose.yml
backend/
├── mvnw
├── mvnw.cmd
├── .mvn/wrapper/
├── pom.xml
└── src/
    ├── main/
    │   ├── java/com/comedor/
    │   │   ├── ComedorApplication.java
    │   │   ├── shared/
    │   │   │   ├── config/
    │   │   │   ├── exception/
    │   │   │   ├── security/
    │   │   │   └── text/
    │   │   ├── auth/
    │   │   │   ├── controller/
    │   │   │   ├── dto/
    │   │   │   ├── model/
    │   │   │   ├── repository/
    │   │   │   └── service/
    │   │   └── establishment/
    │   │       ├── config/
    │   │       ├── controller/
    │   │       ├── dto/
    │   │       ├── model/
    │   │       ├── repository/
    │   │       └── service/
    │   └── resources/
    │       ├── application.yml
    │       ├── application-dev.yml
    │       └── db/migration/
    │           └── V1__init_diner_access.sql
    └── test/
        └── java/com/comedor/
            ├── shared/
            ├── auth/
            └── establishment/
frontend/
├── package.json
├── vite.config.ts
├── tsconfig.json
├── index.html
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── api/
    ├── auth/
    ├── establishments/
    ├── routes/
    ├── components/
    └── test/
```

**Structure Decision**: Web application monorepo separating `backend/`
(package-by-feature `auth`, `establishment`, and minimal `shared/` security,
exception, and NFD text utilities) and `frontend/` (Vite + React + TypeScript
organized by domain `auth/` and `establishments/` plus `api/`, `routes/`, and
shared UI primitives).

## Architecture & Design Decisions

- **Persistence & Migrations**: Detailed in [data-model.md](./data-model.md).
  Flyway migration `V1__init_diner_access.sql` creates `establishments` and
  `users`. A `@Profile("dev")` runner seeds `"Comedor Central"`,
  `"Comedor Norte"`, `"Comedor Unión"`, and `"Comedor Suspendido"` only in local
  `dev`.
- **Backend Validation & Security**: Detailed in
  [contracts/api-v1.md](./contracts/api-v1.md). `auth` handles registration
  (`POST /api/v1/diner/auth/register`), sign-in
  (`POST /api/v1/diner/auth/login`), and current session inspection
  (`GET /api/v1/diner/me`); `establishment` handles listing/search
  (`GET /api/v1/establishments`), selection
  (`PUT /api/v1/diner/active-establishment`), and clearing
  (`DELETE /api/v1/diner/active-establishment`). Default JWT TTL is `24 hours`
  (`86400s`, configurable via `application.yml`). Email normalization,
  concurrent `uk_users_email` collision mapping (`409 EMAIL_ALREADY_EXISTS`),
  BCrypt 72-byte password cap, uniform `401` rejection for Staff/inactive
  users, and stale deactivated-venue cleanup execute atomically on the server.
- **Frontend SPA & Visual Governance**: Detailed in
  [contracts/frontend-routes.md](./contracts/frontend-routes.md). Enforces
  `design-taste-frontend-v1` (Diner Portal editorial light theme), `AuthContext`
  with Bearer JWT + protected-only `401` expiry redirect (never triggered by
  public `/login` `401` responses), `@tanstack/react-query` queries/mutations
  with `"Reintentar"` recovery (`FR-019`), a 2-column clickable editorial table
  (`Establecimiento`, `Estado`) with row skeletons and `"Actual"` badge on
  `/establishments`, `"Cerrar sesión"` from `/establishments` clearing the
  server active venue before local logout, and instant NFD in-memory filtering
  on `/establishments`.
- **Testing Matrix (TDD)**:
  - *Backend Unit (`JUnit 5 + Mockito`)*: email normalization, password policy
    boundaries (8–72 bytes, verbatim whitespace), NFD text normalizer,
    register/login service rules, uniform staff/inactive rejection, open/closed
    selection vs. deactivated rejection, idempotent selection, and stale-venue
    auto-clear.
  - *Backend Integration & API (`MockMvc + Testcontainers PostgreSQL`)*: real
    Flyway `V1` execution, unique email constraints and concurrent `409`
    collision mapping, full HTTP status codes (`200`, `201`, `400`, `401`,
    `403` for Staff JWT on Diner endpoints, `404`, `409`), cross-request
    persistence of `active_establishment_id`, mid-session account suspension,
    and expired JWT enforcement.
  - *Frontend (`Vitest + React Testing Library`)*: form inline validation with
    canonical Spanish messages, password visibility toggle (`type="button"`),
    `401`/`409`/`5xx`/network error mapping, route guards, real-time NFD
    search, loading/empty/error+retry states (list and selection mutation),
    open/closed badges, reload persistence, venue switching, sign-out keeping
    server selection, keyboard focus, `aria-*` attributes, and reduced-motion
    support.
- **Out of Scope**: Password recovery (`1.3.1`), profile/dietary preferences
  (`1.4.x`), staff login/onboarding, Admin schedule UI (`2.1.1`), dish
  catalog/cart/payments, login throttling/lockout, pre-login email
  verification, OAuth, and real-time multi-tab synchronization.
- **End-to-End Verification**: Documented in [quickstart.md](./quickstart.md).

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No Constitution violations or unjustified complexity deviations exist in this
plan.
