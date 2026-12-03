# Frontend Routes & Surface Contract: Admin Workspace (`/admin`)

**Feature**: `003-admin-staff-hours`
**Design Governance**: `.agent/skills/impeccable/SKILL.md`, `DESIGN.md` ("Porcelana & Azul Real"), and surface brief [frontend-src-admin-adminworkspacepage-tsx.md](../../../.impeccable/surfaces/frontend-src-admin-adminworkspacepage-tsx.md) (`Navegación Lateral + Matriz Operativa`, `seed:3fc60649a1b3f193`).

## 1. Routes & Role Guards

| Path | Guard | Authorized Role | Behavior |
| :--- | :--- | :--- | :--- |
| `/admin` | `RequireStaffRole("ADMIN")` | `ADMIN` | Renders `AdminWorkspacePage` (replacing placeholder `StaffLandingShell` for `ADMIN`; `CHEF` and `COUNTER_MANAGER` keep `StaffLandingShell` at `/kitchen` and `/counter`). |
| `/preview/admin` | Dev-only `PreviewSessionProvider` | Dev mock `ADMIN` | Allows visual/impeccable inspection in Vite dev mode (`npm run dev`). |

## 2. Mid-Session Role Synchronization Contract (`FR-013`)

1. **Self-demotion by an Admin with peers**:
   - When `PATCH /api/v1/admin/staff/{ownId}/role` succeeds with a new role (`CHEF` or `COUNTER_MANAGER`), frontend updates `AuthContext` (`updateSessionRole` / `refreshProfile` via `/staff/me`), invalidates staff React Query cache, and `RequireStaffRole` immediately redirects to `/kitchen` or `/counter`.
2. **Role change triggered by another Admin**:
   - `apiClient.ts` invokes `forbiddenHandler()` on `403 FORBIDDEN` responses from non-public endpoints.
   - `AuthContext` also listens to `window` `focus` events (throttled when an authenticated Staff session is active) and refreshes `GET /api/v1/staff/me`.
   - Whenever `GET /api/v1/staff/me` returns a `role` different from the stored `sessionUser.role`, `AuthContext` updates `sessionUser` + `localStorage`, clears stale queries, and `RouteGuards` redirects to the newly authorized route (`/admin`, `/kitchen`, or `/counter`).

## 3. `/admin` Surface Architecture ("Navegación Lateral + Matriz Operativa")

- **Shell**: `TopBar` (`64px`, `#0F172A`, `"Sistema Comedor"`, `"Cerrar sesión"`) + responsive two-column shell (`grid-cols-1 md:grid-cols-[260px_1fr]`, `min-h-[100dvh]`, `#F8FAFC` background).
- **Left Navigation Rail (`AdminSidebarNav`)**:
  - Establishment summary card showing `establishment.name`, `"Administrador"` role badge, live `"Abierto"` (`#166534`) / `"Cerrado"` (`#92400E` or `#DC2626`) badge, and fixed timezone (`America/Argentina/Buenos_Aires`).
  - Active section selectors (`Personal y roles` with active count pill, `Días y horarios` with `Lun–Dom` pill).
  - Read-only upcoming section cues (`Inventario · Sprint 2`, `Revisión de menú · Sprint 2`, `Reportes · Sprint 5`) clearly marked disabled/upcoming.
- **Section A — `StaffManagementSection` (`Personal y roles`)**:
  - Primary action `+ Dar de alta empleado` toggles an inline progressive disclosure onboarding panel (not a blocking modal).
  - Onboarding form fields: `Nombre`, `Apellido`, `Email personal (notificación)`, `Rol inicial` (`Chef`, `Encargado de mostrador`, `Administrador` — never `Comensal`), inline Spanish validation errors, loading submit state.
  - One-time credential reveal banner (`OneTimeCredentialsPanel`) immediately after creation showing generated `corporateEmail` and `temporaryPassword` in `IBM Plex Mono` (`tabular-nums`), copy actions, optional `emailWarning` alert if SMTP failed, and explicit dismiss button (never re-fetched or stored in browser storage).
  - Active staff matrix/table displaying `Nombre completo`, `Email corporativo` (`IBM Plex Mono`), `Email personal`, and inline role `<select>` (`Administrador`, `Chef`, `Encargado de mostrador`) with disabled/protected state or clear inline Spanish error on `409 LAST_ADMIN_REQUIRED`.
- **Section B — `OperatingHoursSection` (`Días y horarios`)**:
  - 7-row timetable matrix (`Lunes`–`Domingo`) with accessible open/closed toggle (`Abierto` / `Cerrado`), `Apertura` and `Cierre` time inputs (`IBM Plex Mono` `tabular-nums`, disabled/muted when day is closed), per-day inline error highlighting when `closeTime <= openTime`, `"Guardar horarios"` primary button, and immediate confirmation feedback updating the sidebar's live `"Abierto"` / `"Cerrado"` badge.
- **Required States & Governance**:
  - Loading skeleton placeholders (`animate-pulse motion-reduce:animate-none`), empty/single-admin helpful onboarding cue, inline Spanish error alerts with retry actions, `@phosphor-icons/react` exclusively, zero emojis, `DM Sans` + `IBM Plex Mono` (`tabular-nums`), and `impeccable` `craft-floor.md` + `critique` + `audit` + `polish` closeout.

## 4. Diner Views Live Schedule & Status Synchronization (`US1` Extension)

- **Establishment Selection (`/establishments`, `EstablishmentSelectPage`)**:
  - Enables `refetchOnWindowFocus: true` on `['establishments']` in addition to mount/navigation fetching.
  - Displays today's schedule inline in `IBM Plex Mono` (`tabular-nums`): `Hoy: Abierto 24 hs` (`00:00`–`23:59`), `Hoy: HH:mm–HH:mm`, or `Hoy: Cerrado`.
  - Includes an expandable `"Ver horarios"` button inside each row (isolating clicks with `stopPropagation`) revealing the Monday–Sunday schedule without selecting the venue.
- **Diner Home (`/`, `DinerHomePage`) & `AuthContext`**:
  - Adds `refreshDinerProfile()` backed by `GET /api/v1/diner/me` (invoked on `/` mount and throttled `window` `focus` while authenticated as `DINER`).
  - Displays only the live `"Abierto"` / `"Cerrado"` badge on `/` (no schedule table).
