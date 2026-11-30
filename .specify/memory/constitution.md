# Sistema Comedor Constitution

## Core Principles

### I. Modular Layered Monorepo & Decoupled Integrations

The repository MUST maintain a monorepo layout separating `backend/` and
`frontend/`, with domain specifications and the 6-sprint MVP roadmap
(71 user stories across 4 roles) tracked in `Documentos/`. The Java
backend MUST be structured as a modular monolith organized
package-by-feature (`<domain>.{controller,service,repository,dto,model}`),
covering domains such as `auth`, `establishment`, `inventory`, `menu`,
`cart`, `orders`, `payments`, `ratings`, and `reports`.

Every backend module MUST enforce the layered flow
`Controller -> Service -> Repository + DTOs`. Controllers MUST NEVER
expose JPA `@Entity` classes directly in API requests or responses.
External integrations (Mercado Pago payment gateway, transactional email
delivery, and image storage) MUST be decoupled behind explicit Java
interfaces with mockable/sandbox adapters for local development and
automated tests.

Rationale: Package-by-feature modularization prevents cross-domain
coupling across 71 stories while preserving monolith simplicity for a
6-week MVP, and explicit port interfaces enable deterministic offline
testing.

### II. Strict Test-First (TDD) (NON-NEGOTIABLE)

Test-Driven Development (TDD) is mandatory for every user story across
backend and frontend. Developers and coding agents MUST write the
automated test file first (Red) and verify its failure before creating
the production implementation file (Green), followed by safe refactoring.

Backend tests MUST use JUnit 5 with Mockito and Spring Boot Test to
verify domain invariants, transactional behavior, RBAC rules, and
controller contracts. Frontend tests MUST use Vitest with React Testing
Library to verify component rendering states, role-based routing guards,
and user interactions.

Rationale: Writing tests directly from the `Given / When / Then`
acceptance criteria in `Documentos/Backlog_*.md` prevents regressions
and pairs cleanly with the one-file-per-turn workflow.

### III. Strict RBAC, Dual Access Portals & Multi-Establishment Isolation

All multi-establishment resources MUST enforce strict logical isolation:
`establishment_id` MUST be validated at the service and security layers
on every query, mutation, and real-time subscription so users in one
establishment cannot access or modify another establishment's data.

Role-Based Access Control (RBAC) MUST enforce four distinct roles:
`DINER`, `CHEF`, `COUNTER_MANAGER`, and `ADMIN`. The frontend MUST provide
two separated login flows:

- **Diner Portal:** public registration, login, password recovery, and
  manual establishment search and selection.
- **Staff Portal:** employee login (`ADMIN`, `CHEF`, `COUNTER_MANAGER`)
  with no public self-registration and automatic role-based redirection
  to `/admin`, `/kitchen`, or `/counter`.

Cross-role routes and endpoints MUST be denied server-side and
redirected client-side. Business rules MUST prevent deleting or demoting
the last active `ADMIN` of an establishment, and suspending or
deactivating an employee account MUST immediately invalidate active
sessions while preserving historical records.

Rationale: Strict tenant and role isolation protects operational
security across customer ordering, kitchen preparation, counter
dispatch, and store administration.

### IV. Transactional Integrity, Stock Atomicity & Order State Machine

Recipe-based ingredient stock deduction MUST execute within an atomic
ACID database transaction using concurrency control (optimistic locking
via `@Version` or pessimistic row locking) and strict idempotency on
Mercado Pago webhook/payment confirmations. Stock deduction MUST execute
exclusively upon confirmed approved payment; rejected or canceled
payments MUST leave ingredient stock and the diner's cart completely
untouched.

Dish availability ("Agotado" / Out of Stock) and critical-stock
restocking alerts MUST recalculate automatically whenever stock changes
via confirmed orders or manual inventory updates. Orders MUST follow a
strict forward-only state machine
(`PENDING -> IN_PREPARATION -> READY -> DELIVERED`), requiring numeric
pickup-code validation at the counter and rejecting duplicate delivery
attempts. Discontinued ingredients and deactivated employees MUST use
soft deletion (`deleted_at` and/or `active` status flags) to preserve
historical recipes, orders, and reports.

Rationale: Concurrent checkouts and payment webhook retries can oversell
limited kitchen inventory or corrupt historical audit trails unless
stock, payments, and state transitions are strictly atomic and
idempotent.

### V. Real-Time Synchronization & External Fault Resilience

Operational queues—kitchen incoming paid orders, counter
ready-for-pickup orders, and diner order-tracking plus kitchen delay
alerts—MUST synchronize in real time via WebSocket/STOMP on
establishment-isolated topics (`/topic/establishments/{id}/...`). STOMP
topic subscriptions MUST enforce authentication, role authorization, and
`establishment_id` ownership.

Failures in non-transactional external services (such as receipt email
dispatch) MUST NOT roll back or lose confirmed paid orders; failed
external dispatches MUST be logged and queued for asynchronous retry.

Rationale: Real-time synchronization removes manual polling delays
between kitchen, counter, and diners, while fault isolation keeps
checkout reliable when external SMTP providers fail.

### VI. Frontend Design Governance (`design-taste-frontend-v1`)

Every frontend planning and implementation task MUST explicitly invoke
and apply the `design-taste-frontend-v1` skill
(`~/.agents/skills/design-taste-frontend-v1/SKILL.md`), verifying
installed packages in `package.json` before importing any third-party
library.

- **Vite SPA Override:** Because `frontend/` is a standalone React +
  Vite SPA, rules exclusive to Next.js or React Server Components
  (`RSC`, `"use client"` directives) MUST be omitted.
- **Core UI Standards:** Interfaces MUST use Tailwind CSS, standardized
  icon primitives (`@phosphor-icons/react` or `@radix-ui/react-icons`)
  with zero emojis in code or UI, approved modern typography (banning
  `Inter` and generic purple/neon gradients), full interactive state
  coverage (`loading` skeletons, `empty`, inline `error`, and tactile
  `:active` feedback), `min-h-[100dvh]` instead of `h-screen`, and
  mobile-first responsive CSS Grids.
- **Dual Visual Identity:**
  - **Diner Portal:** warm, fluid editorial light aesthetic highlighting
    dish photography and the establishment's configurable primary brand
    color.
  - **Staff Portal (`ADMIN`, `CHEF`, `COUNTER_MANAGER`):** clean,
    high-readability operational light aesthetic optimized for rapid
    scanning of tickets, timers, pickup codes, and tables, with zero
    distracting perpetual animations in kitchen or counter views.

Rationale: Separating editorial customer engagement from calm,
high-legibility operational screens prevents visual fatigue and
distraction during live kitchen and counter service.

### VII. Incremental Pedagogical Implementation Workflow (NON-NEGOTIABLE)

Every implementation task affecting source files (Java, TypeScript, TSX,
CSS), automated tests, Flyway SQL migrations, or configuration files
MUST obey three non-negotiable gates:

1. **Strict Granularity (1 File Per Turn):** Creating or modifying more
   than one (1) file in a single turn is strictly prohibited. Combined
   with Principle II (TDD), each cycle step occupies an independent
   turn: Turn 1 writes only the test file (Red) and pauses; Turn 2
   writes only the implementation file (Green) and pauses.
2. **Mandatory 3-Point Explanation:** Before or after writing each file,
   the agent MUST explain in Spanish: (1) what problem this file solves
   in the architecture, (2) why this design decision was chosen and
   which alternative was discarded, and (3) key syntax details of the
   language or framework used.
3. **Human-in-the-Loop Confirmation Gate:** Execution MUST stop at the
   end of every file and wait for the explicit confirmation
   `"Entendido, continuemos"` before advancing to the next file or task.

Rationale: One-file-per-turn execution with mandatory architectural and
syntactic explanations ensures full developer comprehension,
reviewability, and control throughout the 6-sprint build.

## Additional Constraints: Technology Stack, Language & Code Conventions

- **Backend Stack:** Java 21 LTS, Spring Boot 3, Spring Security
  (stateless JWT), Spring Data JPA (Hibernate), WebSocket/STOMP,
  PostgreSQL, and Flyway (versioned SQL migrations; relying on JPA
  `ddl-auto=update` in standard or production flows is prohibited).
- **Frontend Stack:** React, Vite, TypeScript, and Tailwind CSS
  (governed by `design-taste-frontend-v1`).
- **Local Development Environment:** Docker Compose running PostgreSQL
  and Mailpit (local SMTP server for testing password recovery and
  payment receipt emails).
- **Language Policy:**
  - This constitution, all source code identifiers (classes, methods,
    variables, DTOs, REST endpoints, WebSocket topics, SQL
    tables/columns), automated tests, commit messages, and technical
    documentation MUST be written in **English**.
  - User-facing UI copy, user-visible validation/error messages, and
    transactional emails MUST be written in **Spanish**.
  - Pedagogical 3-point explanations to the developer during
    implementation MUST be written in **Spanish**.
- **Code Formatting & Comment Conventions:**
  - Always use single-line comments in English: `//` in Java,
    TypeScript, and TSX (block comments `/* */` and Javadoc `/** */`
    blocks are strictly prohibited); `--` in Flyway SQL migrations; avoid
    comments inside CSS/Tailwind files.
  - Indentation MUST use 4 spaces in Java files and 2 spaces in
    TypeScript, TSX, and CSS files.

## Development Workflow & Quality Gates

- **Spec Kit Scope Separation:** Spec Kit planning artifacts
  (`spec.md`, `plan.md`, `tasks.md`, and checklists) follow the standard
  Spec Kit authoring flow. Principle VII strictly governs all
  implementation, test, migration, and configuration files.
- **Requirement Traceability:** Every feature specification and task
  breakdown MUST trace directly to the sprint schedule
  (`Documentos/Cronograma.md`) and role acceptance criteria
  (`Documentos/Backlog_*.md`).
- **Definition of Done per Implementation Pair:** An implementation unit
  is complete only when its TDD test file was written first, its
  production file passes the automated test suite (`mvn test` or
  `vitest run`), RBAC and `establishment_id` checks are verified, and
  frontend work passes `design-taste-frontend-v1` pre-flight checks.
- **Git Tracking Exclusions:** The four local CSV user story map exports
  (`Documentos/User_Story_Map_*.csv`) MUST remain untracked locally and
  MUST NEVER be staged, committed, or pushed to GitHub; they MUST stay
  excluded via the root `.gitignore`.
- **Exclusive Feature Branches:** Every feature specification MUST be
  planned, tasked, and implemented on its own dedicated Git branch named
  `spec-<NNN>-<short-name>` (matching `specs/<NNN>-<short-name>/`, e.g.,
  `spec-001-diner-access-establishment`), never directly on `main`. Changes
  MUST merge into `main` only after feature verification is complete.

## Governance

- **Supremacy:** This constitution supersedes all other coding
  conventions, template defaults, and ad-hoc practices in the
  repository.
- **Compliance Verification:** Every `/speckit-plan`, `/speckit-tasks`,
  `/speckit-analyze`, and code review MUST include an explicit
  Constitution Check validating compliance with Principles I–VII, stack
  constraints, and formatting rules. Any justified complexity or
  deviation MUST be recorded in the plan's Complexity Tracking table
  before implementation.
- **Amendment & Versioning Policy:** Amendments require explicit
  project-owner approval, documented rationale, and a semantic version
  update (`MAJOR.MINOR.PATCH`):
  - `MAJOR`: Backward-incompatible principle removals, redefinitions, or
    stack changes.
  - `MINOR`: New principles or sections added, or materially expanded
    mandatory governance rules.
  - `PATCH`: Non-semantic clarifications, wording refinements, or typo
    corrections.
- **Runtime Guidance:** Use `.specify/memory/constitution.md` as the
  primary governance source, `Documentos/*.md` for functional scope and
  acceptance criteria, and
  `~/.agents/skills/design-taste-frontend-v1/SKILL.md` for frontend
  design rules.

**Version**: 1.1.1 | **Ratified**: 2026-11-29 | **Last Amended**: 2026-11-30
