# Frontend UI & Route Contract: Staff Portal (`002`)

**Feature**: `002-staff-access-routing`
**Design Governance**: `.agents/skills/design-taste-frontend-v1/SKILL.md` (adapted for React + Vite SPA) & Constitution Principle VI
**UI Language**: 100% Spanish for labels, role names, placeholders, notices, and errors.

## 1. Visual System (Staff Portal Operational Light)

- **Color Tokens**:
  - Background surface: `#FAF9F6`
  - Operational card/panel surface: `#FFFFFF` with crisp `border-stone-200`
  - Primary text: `#18181B` (`zinc-900`); secondary `#52525B` (`zinc-600`)
  - Singular accent: `#B45309` (restrained amber/terracotta for primary actions & focus rings)
- **Typography**: `Outfit` for headings/titles, `Plus Jakarta Sans` for body copy (`Inter` banned).
- **Icons & Motion**: `@phosphor-icons/react` exclusively, zero emojis anywhere. **Zero perpetual distracting animations** on `/admin`, `/kitchen`, and `/counter`.
- **Layout**: `min-h-[100dvh]` (never `h-screen`), responsive grid collapsing cleanly on mobile (`>= 320px`).

## 2. Role Labels & Home Routes

| Role | Canonical Spanish Label | Authorized Home Route | Context API Endpoint |
| :--- | :--- | :--- | :--- |
| `ADMIN` | `"Administrador"` | `/admin` | `GET /api/v1/admin/context` |
| `CHEF` | `"Chef"` | `/kitchen` | `GET /api/v1/kitchen/context` |
| `COUNTER_MANAGER` | `"Encargado de mostrador"` | `/counter` | `GET /api/v1/counter/context` |
| `DINER` | `"Comensal"` | `/` (or `/establishments`) | `GET /api/v1/diner/me` |

## 3. Routes & Navigation Guards (`react-router-dom`)

| Route | Guard | Behavior |
| :--- | :--- | :--- |
| `/staff/login` | `PublicOnlyRoute` | Authenticated user redirects to own role home (`/admin`, `/kitchen`, `/counter`, `/`, or `/establishments`); shows `expiredNotice` only on protected-call `401` (never on failed `/staff/login` `401`); subtle link back to `/login` |
| `/login` | `PublicOnlyRoute` | Authenticated user (including Staff) redirects to own role home; includes subtle link to `/staff/login` |
| `/register` | `PublicOnlyRoute` | Authenticated user (including Staff) redirects to own role home |
| `/admin` | `RequireStaffRole(ADMIN)` | Unauthenticated -> `/staff/login`; other roles -> own home route; fetches `GET /api/v1/admin/context` |
| `/kitchen` | `RequireStaffRole(CHEF)` | Unauthenticated -> `/staff/login`; other roles -> own home route; fetches `GET /api/v1/kitchen/context` |
| `/counter` | `RequireStaffRole(COUNTER_MANAGER)` | Unauthenticated -> `/staff/login`; other roles -> own home route; fetches `GET /api/v1/counter/context` |
| `/establishments` | `RequireDinerAuth` | Unauthenticated -> `/login`; Staff roles -> own staff home route |
| `/` | `RequireDinerAuth` + `RequireEstablishment` | Unauthenticated -> `/login`; Staff roles -> own staff home route |
| `*` | Fallback | Authenticated -> own role home route; unauthenticated -> `/login` |

## 4. `AuthContext` & `apiClient` Updates

- **`apiClient.ts`**:
  - `PUBLIC_AUTH_ENDPOINTS` includes `/diner/auth/login`, `/diner/auth/register`, and `/staff/auth/login`.
  - `401` on any non-public endpoint invokes `unauthorizedHandler` with the current request context so `AuthContext` clears local storage and sets `expiredNotice = "Tu sesión expiró. Inicia sesión nuevamente."`.
- **`AuthContext.tsx`**:
  - Generalized `sessionUser: AuthUserProfile | null` (union/shared shape supporting `DinerProfile` and `StaffProfile`).
  - `getHomeRouteForUser(user)` helper returns `/admin`, `/kitchen`, `/counter`, or `/` / `/establishments`.
  - `signOut()` clears `auth_token`, `auth_profile`, and React Query cache; staff views navigate to `/staff/login`, diner views navigate to `/login`.
- **Staff Landing Views (`StaffLandingShell`)**:
  - Renders loading skeleton while verifying `/api/v1/{admin|kitchen|counter}/context`, error + `"Reintentar"` on `5xx`/network failure, and on `200` displays:
    - Establishment name and `"Abierto"` / `"Cerrado"` badge
    - Staff email and Spanish role badge
    - Explicit `"Cerrar sesión"` button (`type="button"`)
    - Clear Spanish placeholder panel announcing upcoming modules (`Admin`: configuración operativa y gestión de personal; `Kitchen`: cola de pedidos en tiempo real e ingredientes; `Counter`: cola de pedidos listos para entrega).
