# Quickstart & End-to-End Validation: Staff Portal (`002`)

**Feature**: `002-staff-access-routing`

## 1. Prerequisites

- Docker Compose running (`docker compose up -d` from repo root) for PostgreSQL 16 (`localhost:5432`) and Mailpit.
- Backend running with `dev` profile: `cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev`
- Frontend running: `cd frontend && npm run dev` (`http://localhost:5173`)

### Seeded Staff Accounts (`@Profile("dev")`, `"Comedor Central"`)

| Role | Email | Password | Expected Home Route |
| :--- | :--- | :--- | :--- |
| `ADMIN` | `admin.dev@comedor.local` | `DevPass2026` | `/admin` |
| `CHEF` | `chef.dev@comedor.local` | `DevPass2026` | `/kitchen` |
| `COUNTER_MANAGER` | `counter.dev@comedor.local` | `DevPass2026` | `/counter` |

## 2. Automated Verification Commands

- **Backend (JUnit 5 + Mockito + Testcontainers PostgreSQL 16)**:
  - `cd backend && ./mvnw -B test`
- **Frontend (Vitest + React Testing Library + TypeScript + Vite build)**:
  - `cd frontend && npm test -- --run && npm run build`

## 3. Manual E2E Scenarios

1. **Staff Sign-In & Role Redirection (`ADMIN`, `CHEF`, `COUNTER_MANAGER`)**:
   - Open `http://localhost:5173/staff/login`.
   - Sign in with each seeded account (`admin.dev@comedor.local`, `chef.dev@comedor.local`, `counter.dev@comedor.local`).
   - Verify automatic redirect to `/admin`, `/kitchen`, and `/counter` respectively, displaying the email, Spanish role label, `"Comedor Central"`, and `"Cerrar sesión"`.
2. **Cross-Role & Cross-Portal Isolation**:
   - While signed in as `CHEF` on `/kitchen`, manually navigate to `/admin`, `/counter`, `/`, `/establishments`, `/login`, `/register`, and `/staff/login` -> verify immediate redirect back to `/kitchen` with zero loops.
   - Verify `GET /api/v1/admin/context` with the Chef's JWT returns HTTP `403`.
3. **Uniform Invalid Credentials & Cross-Portal Rejection**:
   - On `/staff/login`, submit wrong password, unknown email, or a registered `DINER` email -> verify single `"Credenciales inválidas."` banner (and zero expired-session banner).
4. **Reload Persistence & Sign-Out**:
   - Reload `/kitchen` (F5) -> verify session persists and `"Comedor Central"` remains visible.
   - Click `"Cerrar sesión"` -> verify redirect to `/staff/login`; visiting `/kitchen` afterwards redirects to `/staff/login`.
