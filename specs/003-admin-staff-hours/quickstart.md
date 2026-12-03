# Quickstart & End-to-End Validation Guide: Admin Staff Management & Operating Hours

**Feature**: `003-admin-staff-hours` | **Branch**: `spec-003-admin-staff-hours`
**Contracts**: [api-v1.md](./contracts/api-v1.md) · [frontend-routes.md](./contracts/frontend-routes.md) · **Data Model**: [data-model.md](./data-model.md)

## 1. Prerequisites & Local Services

1. Start PostgreSQL 16 and Mailpit (`1025` SMTP, `8025` web UI):
   ```bash
   docker compose up -d
   ```
2. Start Backend (`dev` profile runs Flyway `V1`–`V3` and seeds `Comedor Central`, `Comedor Unión`, `Comedor Norte`, `Comedor Suspendido`, and dev staff):
   ```bash
   cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
   ```
3. Start Frontend:
   ```bash
   cd frontend && npm run dev
   ```

## 2. Automated Verification Suites

- **Backend (JUnit 5 + Mockito + MockMvc + Testcontainers):**
  ```bash
  cd backend && ./mvnw test
  ```
- **Frontend (Vitest + React Testing Library + production build check):**
  ```bash
  cd frontend && npm test -- --run && npm run build
  ```
- **Design Governance (`impeccable` gate):**
  - Verify `craft-floor.md` compliance, run `.agent/skills/impeccable/scripts/impeccable detect --json` on modified `frontend/src/**` targets, and complete `critique`, `audit`, and `polish` against [frontend-src-admin-adminworkspacepage-tsx.md](../../.impeccable/surfaces/frontend-src-admin-adminworkspacepage-tsx.md) before merging.

## 3. End-to-End Manual Validation Scenarios

1. **Operating Hours Configuration (`Administrador 2.1.1`)**:
   - Sign in on `/staff/login` as `admin.dev@comedor.local` (`DevPass2026`).
   - Open **Días y horarios** in `/admin`; verify `Comedor Central` shows initialized 24/7 schedule and `America/Argentina/Buenos_Aires`.
   - Set an open day with closing time `<=` opening time and submit -> verify inline Spanish validation error without overwriting persisted hours.
   - Save a valid Monday–Sunday schedule -> verify live `"Abierto"` / `"Cerrado"` badge updates in `/admin` and reflects in Diner `/establishments`.
2. **Employee Onboarding & Diner Compatibility (`Administrador 3.1.1`)**:
   - Open **Personal y roles** -> `+ Dar de alta empleado`, enter `María José`, `Pérez`, `maria.personal@example.com`, role `Chef`, and submit.
   - Verify one-time reveal displays `maria.perez@comedor-central.com` + temporary password, and verify onboarding email arrives in Mailpit (`http://localhost:8025`) with both credentials.
   - Create a homonym `María`, `Pérez`, `maria2.personal@example.com` -> verify collision resolves to `maria.perez2@comedor-central.com`.
   - Attempt duplicate personal email `maria.personal@example.com` -> verify Spanish duplicate error (`409`).
   - Register a Diner on `/register` using `maria.personal@example.com` -> verify Diner registration succeeds independently.
   - Sign in on `/staff/login` using `maria.perez@comedor-central.com` + generated temporary password -> verify automatic landing on `/kitchen`.
3. **Role Modification, Last-Admin Protection & Live Sync (`Administrador 3.1.2`)**:
   - Attempt to change `admin.dev@comedor.local` from `ADMIN` to `CHEF` while it is the sole active admin -> verify rejection (`409`) and preserved `ADMIN` role.
   - Change `maria.perez@comedor-central.com` from `CHEF` to `COUNTER_MANAGER` -> verify Maria's active session (on action, focus, or reload) synchronizes and redirects automatically to `/counter`.
   - Promote a second employee to `ADMIN`, then demote `admin.dev@comedor.local` to `CHEF` -> verify immediate redirection to `/kitchen`.
