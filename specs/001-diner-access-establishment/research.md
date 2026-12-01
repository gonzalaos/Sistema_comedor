# Technical Research: Diner Access and Establishment Selection

**Feature**: `001-diner-access-establishment`
**Date**: 2026-11-29
**Status**: Complete (Phase 0)

## 1. Local Toolchain & Monorepo Bootstrap

- **Decision**: Bootstrap a monorepo with `docker-compose.yml` at the root,
  `backend/` using Java 21 LTS + Spring Boot 3.4.x + Maven Wrapper (`./mvnw`),
  and `frontend/` using React 19 + Vite 6 + TypeScript + Tailwind CSS v4.
- **Rationale**: Environment inspection confirmed OpenJDK `21.0.13`, Node
  `v26.12.0`, Docker `29.9.2`, and Docker Compose `5.6.1`, while global `mvn`
  was absent from `PATH` (`npm` is available in the user's shell). Bundling the
  Maven Wrapper (`./mvnw`) makes backend builds/tests self-contained.
- **Alternatives considered**:
  - *Gradle instead of Maven*: Rejected because
    `.specify/memory/constitution.md` explicitly references `mvn test` and Maven
    Wrapper is standard for Spring Boot 3 projects.
  - *Separate repositories*: Rejected by Constitution Principle I (monorepo
    required).

## 2. JWT Transport, Stateless Filter, and Session Lifecycle

- **Decision**: Issue stateless signed HMAC-SHA256 (HS256) JWT access tokens
  returned in the auth response body and transmitted by the React SPA via
  `Authorization: Bearer <token>`. Store the token in browser `localStorage`
  wrapped by `AuthContext`, validate token signature/expiration plus database
  account active status (`active = true` and `deleted_at IS NULL`) and `DINER`
  role on every protected request, and treat sign-out from `/` as immediate
  client-side token removal while keeping `active_establishment_id` persisted in
  the database. When signing out from `/establishments`, the SPA first invokes
  `DELETE /api/v1/diner/active-establishment` (`204 No Content`, idempotent) so
  the diner starts without a selected venue on next sign-in; if that server call
  fails (`5xx`/network), sign-out is halted with a Spanish error notice so the
  invariant holds. Global `401` expired-session handling is restricted strictly
  to protected requests so failed public `/login` `401` responses display only
  `"Credenciales inválidas."`.
- **Rationale**: Avoids cross-origin cookie/CSRF complexity between Vite
  (`localhost:5173`) and Spring Boot (`localhost:8080`), integrates cleanly with
  future WebSocket/STOMP `CONNECT` headers in Sprint 4, and enforces real-time
  account suspension checks against the database without introducing a
  `refresh_tokens` table in Sprint 1.
- **Alternatives considered**:
  - *HttpOnly Cookie + CSRF token*: Rejected for Sprint 1 due to extra CORS,
    `X-XSRF-TOKEN`, logout endpoint, and WebSocket handshake complexity under
    Sprint 1 constraints.
  - *Short-lived memory token + persisted Refresh Token*: Deferred to future
    security hardening because it doubles auth schema and endpoints in Sprint 1.

## 3. Password Hashing, Validation, and Uniform Auth Rejection

- **Decision**: Normalize email with `trim().toLowerCase(Locale.ROOT)` before
  uniqueness checks, persistence, and lookup. Validate passwords on both client
  and server with minimum 8 characters, at least 1 ASCII/Unicode letter, at
  least 1 digit, and a maximum of 72 UTF-8 bytes (aligned with BCrypt's input
  limit). Hash passwords with `BCryptPasswordEncoder` (strength 10). On Diner
  Portal sign-in, reject unknown emails, wrong passwords, inactive/suspended
  accounts, and non-`DINER` staff accounts (`CHEF`, `COUNTER_MANAGER`, `ADMIN`)
  with the identical HTTP `401` payload and generic Spanish message
  (`"Credenciales inválidas."`).
- **Rationale**: Prevents silent BCrypt truncation bugs above 72 bytes, prevents
  case/whitespace duplicate accounts across roles, and prevents account or role
  enumeration on the Diner Portal.
- **Alternatives considered**:
  - *Argon2*: Requires native library dependencies (`libargon2` / BouncyCastle
    tuning) whereas Spring Security's `BCryptPasswordEncoder` is built-in and
    battle-tested.
  - *Returning HTTP 403 for Staff on Diner Portal*: Rejected because `403` would
    leak that an email exists and belongs to a Staff account.

## 4. Accent-Insensitive Search & Open/Closed Bridge

- **Decision**: Persist `normalized_name` alongside `name` on `establishments`
  computed in Java via `Normalizer.normalize(value.trim(), Normalizer.Form.NFD)`
  with combining diacritical marks stripped, internal whitespace runs collapsed
  to single spaces, hyphens/punctuation preserved literally, and lowercased
  (`Locale.ROOT`). The backend `GET /api/v1/establishments` endpoint returns
  enabled establishments (`enabled = true`, sorted consistently by name) and
  supports optional `?q=` filtering against `normalized_name`. The React
  filtering against `normalized_name`. The React frontend fetches the enabled
  list once via `@tanstack/react-query` and applies identical NFD normalization
  in memory for instantaneous filtering on every keystroke. Model
  `establishments.open` (`boolean`, default `true`) as the temporary bridge for
  `"Abierto"` / `"Cerrado"` badges until Admin `2.1.1` schedule evaluation is
  wired in later in Sprint 1.
- **Rationale**: Eliminates database-extension coupling (`CREATE EXTENSION
  unaccent`) across PostgreSQL environments, keeps server API search testable,
  and guarantees instant zero-flicker client filtering (`SC-004`).
- **Alternatives considered**:
  - *PostgreSQL `unaccent` extension*: Rejected to avoid requiring superuser
    extension privileges in Flyway migrations.
  - *Debounced server-only search per keystroke*: Rejected because it adds
    network latency and flicker for small MVP venue counts.

## 5. Server-Persisted Active Establishment & Deactivated Recovery

- **Decision**: Store `active_establishment_id` as a nullable foreign key on
  `users` (`ON DELETE SET NULL`). On sign-in, `GET /api/v1/diner/me`, and
  `PUT /api/v1/diner/active-establishment`, inspect the referenced
  establishment: if `enabled = false`, clear `active_establishment_id = NULL`
  atomically on the user row and signal `staleEstablishmentCleared: true` with
  a Spanish notice (`"El establecimiento seleccionado ya no está disponible."`)
  so the SPA redirects to `/establishments`.
- **Rationale**: Satisfies `FR-014` and `FR-015` across reloads, sign-outs, and
  multiple devices without stale UI state.
- **Alternatives considered**:
  - *Client-only `localStorage` persistence*: Rejected during `/speckit-clarify`
    because selections would be lost across devices or storage resets.

## 6. Testcontainers PostgreSQL & Dev-Only Seed Strategy

- **Decision**: Manage PostgreSQL schema strictly via Flyway migrations
  (`src/main/resources/db/migration/V1__init_diner_access.sql`, with
  `spring.jpa.hibernate.ddl-auto=validate`). Run integration and API tests
  against real PostgreSQL using Testcontainers (`@Testcontainers` +
  `PostgreSQLContainer`) so Flyway migrations and unique constraints are
  verified faithfully. Seed sample establishments (open, closed, and one
  deactivated, including `"Comedor Unión"`) exclusively via a `@Profile("dev")`
  initializer so automated test suites always begin with an empty database.
- **Rationale**: Avoids H2/PostgreSQL SQL dialect mismatches and prevents test
  pollution from hardcoded seed rows.
- **Alternatives considered**:
  - *H2 in PostgreSQL compatibility mode*: Rejected due to dialect divergences
    on constraints, timestamps, and migration parity.
  - *Global Flyway seed migration*: Rejected because it couples automated tests
    to seed data rows.

## 7. Frontend Architecture & `design-taste-frontend-v1` Adaptation

- **Decision**: Structure `frontend/src/` with `react-router-dom` v7,
  `@tanstack/react-query` v5, Tailwind CSS v4 (`@tailwindcss/vite`),
  `@phosphor-icons/react` (consistent `weight="regular"` / `1.5` stroke, zero
  emojis), and `framer-motion` isolated to Diner Portal interactive wrappers.
  Follow `design-taste-frontend-v1` adapted to Vite SPA (omitting Next.js
  `RSC` and `"use client"` rules) with the **Diner Portal** warm light editorial
  theme: warm stone/cream surface (`#FAF9F6`), deep charcoal text (`#18181B`,
  never `#000000`), `Outfit` display + `Plus Jakarta Sans`/`Satoshi` body
  pairing (banning `Inter`), single desaturated warm accent (`#B45309` / amber
  terracotta, `< 80%` saturation, no purple/neon gradients), asymmetric split
  auth layout on `md+` collapsing to single-column mobile (`min-h-[100dvh]`),
  and full `loading` skeleton, `empty`, `no-results`, inline `error`, and
  `:active` tactile states.
- **Rationale**: Satisfies Constitution Principle VI and `FR-016`–`FR-019`
  while keeping server cache, retry (`refetch`), and auth redirects clean.
- **Alternatives considered**:
  - *Raw `fetch` + `useEffect` state*: Rejected because `@tanstack/react-query`
    handles retry (`FR-019`), caching, and cache invalidation across sprints.
