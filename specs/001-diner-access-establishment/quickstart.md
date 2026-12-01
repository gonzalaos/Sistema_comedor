# Quickstart & Validation Guide: Feature 001

**Feature**: `001-diner-access-establishment`
**Scope**: Local bootstrap, automated TDD verification, and end-to-end manual
validation for Diner Access & Establishment Selection.

## 1. Environment Prerequisites

Verified on this workstation during planning:
- **Java**: OpenJDK `21.0.13` (`java -version`)
- **Backend Build**: Maven Wrapper (`./mvnw` inside `backend/` — global `mvn`
  not required)
- **Docker**: Docker `29.9.2` + Docker Compose `5.6.1` (used for PostgreSQL,
  Mailpit, and Testcontainers integration tests)
- **Node.js & Package Manager**: Node `v26.12.0` and `npm` (use `npm` in the
  interactive shell to install `frontend/` dependencies and run Vitest).

## 2. Local Infrastructure Startup

From repository root:

```bash
docker compose up -d
```

Expected services:
- **PostgreSQL 16**: port `5432` (database `sistema_comedor`)
- **Mailpit**: SMTP `1025` / Web UI `8025` (ready for future email sprints)

## 3. Automated Verification Commands (TDD Gates)

### Backend Unit + Testcontainers Integration Tests

Run from `backend/`:

```bash
./mvnw test
```

Must pass:
- Unit tests for email normalization, password policy (including 72-byte
  BCrypt limit), NFD accent-insensitive search, uniform `401` rejection for
  staff/inactive accounts, and stale establishment clearing.
- `@Testcontainers` integration tests executing Flyway `V1` migrations on real
  PostgreSQL and verifying HTTP contracts in
  [api-v1.md](./contracts/api-v1.md).

### Frontend Component & Behavior Tests

Run from `frontend/`:

```bash
npm install
npm test -- --run
```

Must pass:
- Vitest + React Testing Library behavior tests covering `/register`, `/login`,
  route guards, `/establishments` search/loading/empty/error+retry states,
  `"Abierto"`/`"Cerrado"` badges, `/` venue switching, and sign-out per
  [frontend-routes.md](./contracts/frontend-routes.md).

## 4. Running Full Stack Locally

1. **Start Backend (`dev` profile with sample establishments)**:

   ```bash
   cd backend
   ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
   ```

   Wait for Flyway migration `V1` and dev seed (`"Comedor Central"`,
   `"Comedor Norte"`, `"Comedor Unión"`, `"Comedor Suspendido"`).

2. **Start Frontend**:

   ```bash
   cd frontend
   npm run dev
   ```

   Open `http://localhost:5173` in the browser.

## 5. End-to-End Validation Scenarios

1. **Registration & Immediate Session (`1.1.1`)**:
   - Visit `/register`, submit `Maria.Lopez@Mail.com` with surrounding spaces
     and matching `"Comida2026"`, confirm redirect to `/establishments`.
   - Submit duplicate `MARIA.LOPEZ@mail.com` -> verify Spanish error message
     and no duplicate user in DB (`users` table in
     [data-model.md](./data-model.md)).
2. **Real-Time Search, Editorial Table, Badges & Closed Venue (`1.5.1`)**:
   - On `/establishments`, verify table-row skeletons appear briefly and then a
     2-column table (`Establecimiento`, `Estado`) lists `"Comedor Central"`
     (`"Abierto"`), `"Comedor Norte"` (`"Cerrado"`), and `"Comedor Unión"`
     (`"Abierto"`) while `"Comedor Suspendido"` is absent.
   - Type `"union"` -> verify `"Comedor Unión"` remains visible; type `"xyz"` ->
     verify Spanish no-results state + clear button.
   - Click anywhere on the `"Comedor Norte"` row -> verify navigation to `/`
     showing `"Cerrado"` badge and Sprint 3 catalog placeholder.
3. **Persistence, Sign-Out & Cross-Portal Isolation (`1.2.1`)**:
   - Reload `/` -> confirm `"Comedor Norte"` remains active.
   - Click `"Cerrar sesión"` on `/` -> redirects to `/login`; sign in again ->
     lands directly on `/` with `"Comedor Norte"` active.
   - Click `"Cambiar establecimiento"` -> lands on `/establishments`, verify
     `"Comedor Norte"` row displays the subtle `"Actual"` badge.
   - Click `"Cerrar sesión"` on `/establishments` -> clears active establishment
     via `DELETE /api/v1/diner/active-establishment` and redirects to `/login`;
     sign in again -> lands on `/establishments` with no establishment selected.
   - Attempt sign-in on `/login` with the `dev`-seeded Staff account
     (`chef.dev@comedor.local` / `DevPass2026`, role `CHEF`) -> verify ONLY the
     single generic `"Credenciales inválidas."` banner appears (never accompanied
     by `"Tu sesión expiró. Inicia sesión nuevamente."`).
4. **Deactivated Venue Fallback & Network Retry (`FR-015`, `FR-019`)**:
   - Deactivate selected venue in PostgreSQL (`enabled = false`), reload `/` ->
     verify redirect to `/establishments` with Spanish notice.
   - Stop backend temporarily on `/establishments`, trigger reload -> verify
     Spanish error state with `"Reintentar"` button recovers once backend
     returns.
