# Frontend UI & Route Contract: Diner Portal (`001`)

**Feature**: `001-diner-access-establishment`
**Design Governance**: `~/.agents/skills/design-taste-frontend-v1/SKILL.md`
(adapted for React + Vite SPA — no Next.js/RSC/`"use client"` rules)
**UI Language**: 100% Spanish for labels, placeholders, badges, states, and
errors.

## 1. Visual System (Diner Portal Light Editorial)

- **Color Tokens**:
  - Background surface: `#FAF9F6` (warm stone/cream)
  - Elevated card surface: `#FFFFFF` with subtle `border-stone-200/80` and
    background-tinted diffusion shadows
  - Primary text: `#18181B` (`zinc-900`, never `#000000`); secondary `#52525B`
  - Singular desaturated accent: `#B45309` (warm terracotta/amber, `< 80%`
    saturation; no purple/neon gradients)
  - Semantic status badges: `"Abierto"` (emerald-tinted subtle pill) and
    `"Cerrado"` (amber/stone-tinted subtle pill)
- **Typography**: `Outfit` for headlines/titles, `Plus Jakarta Sans` or
  `Satoshi` for body copy (`Inter` strictly banned).
- **Icons & Micro-motion**: `@phosphor-icons/react` exclusively (`weight`
  standardized, zero emojis anywhere). `framer-motion` isolated to Diner Portal
  interactive leaf transitions (`:active` tactile scale `0.98`, list stagger).
- **Layout & Responsiveness**: `min-h-[100dvh]` (never `h-screen`), asymmetric
  50/50 split layout on `md:` for `/login` and `/register` collapsing to single
  column on `< 768px` (`w-full px-4`).

## 2. Routes & Navigation Guards (`react-router-dom`)

<!-- markdownlint-disable MD013 -->

| Route | Guard | Behavior |
| :--- | :--- | :--- |
| `/register` | PublicOnly | Authenticated -> redirect `/` (if active venue) or `/establishments` |
| `/login` | PublicOnly | Authenticated -> redirect `/` or `/establishments`; shows expired-session banner ONLY if redirected by a `401` on a protected call (never on failed login `401`) |
| `/establishments` | RequireDinerAuth | 2-column editorial table (`Establecimiento`, `Estado`) with clickable full rows, `"Actual"` badge on active venue, NFD search filter, and `"Cerrar sesión"` button (clears server active venue before logout) |
| `/` | RequireDinerAuth + RequireEstablishment | Without active venue -> redirect `/establishments`; shows active venue home + Sprint 3 catalog placeholder |
| `*` | Fallback | Redirects to `/` (evaluated through auth/venue guards) |

<!-- markdownlint-enable MD013 -->

## 3. State Management & React Query Keys

- **`AuthContext`**:
  - Hydrates JWT from `localStorage`, validates via `GET /api/v1/diner/me` on
    startup/reload.
  - Exposes `signIn`, `register`, `signOut`, `activeEstablishment`, and
    `staleNotice`. When `POST /login` or `GET /me` returns
    `staleEstablishmentCleared: true`, sets `staleNotice` to
    `"El establecimiento seleccionado ya no está disponible."` and routes to
    `/establishments`.
  - `signOut()` clears local JWT and React Query cache without altering
    `active_establishment_id` on the server, navigating to `/login` (used from
    `/`).
  - Signing out from `/establishments` invokes
    `DELETE /api/v1/diner/active-establishment` first; on `204`, calls
    `signOut()` and navigates to `/login`. On `5xx` or network failure, keeps
    the diner on `/establishments` and shows
    `"No pudimos completar la solicitud. Intenta nuevamente."` (`role="alert"`)
    so they can retry. On `401`, the protected-call `401` handler clears local
    session and redirects to `/login`.
  - Any `401` on **protected** calls (excluding public `/diner/auth/login` and
    `/diner/auth/register`) triggers automatic session clear + redirect to
    `/login` with Spanish notice
    `"Tu sesión expiró. Inicia sesión nuevamente."`. Public `/login` `401`
    responses MUST NEVER trigger `expiredNotice`.
- **React Query (`@tanstack/react-query`)**:
  - `['diner', 'me']`: current session & `activeEstablishment` validation.
  - `['establishments']`: enabled establishments list rendered as a 2-column
    editorial `<table>` (`Establecimiento`, `Estado`) with full-row clickable
    selection, subtle `"Actual"` badge next to the currently active venue when
    switching, `isLoading` (table-row skeletons), `isError` (Spanish error state
    + `"Reintentar"` button calling `refetch()`, preserving and reapplying the
    current search query upon recovery), `data.length === 0` (empty state), and
    real-time client-side NFD filtering (`no-results` state +
    `"Limpiar búsqueda"`).
  - `useMutation` for `PUT /api/v1/diner/active-establishment`: prevents
    duplicate concurrent selections while `isPending` is true, updates
    `AuthContext` / `['diner', 'me']` cache, and navigates to `/`; on `404`
    (`ESTABLISHMENT_UNAVAILABLE`), displays the Spanish unavailability notice
    and invalidates `['establishments']` to refresh the list; on `5xx` or
    network error, keeps the diner on `/establishments` with search intact and
    displays a Spanish error banner with a `"Reintentar"` action.

## 4. Form & Component State Matrix

- **Registration Form (`/register`)**:
  - Fields: `email`, `password` (show/hide toggle), `confirmPassword`
    (show/hide toggle).
  - Real-time/blur/submit inline validation in Spanish using the canonical
    messages in [api-v1.md](./api-v1.md); submit blocked while invalid or
    submitting; maps `400 fieldErrors` and `409` duplicate email banner
    cleanly; `5xx` or network errors display
    `"No pudimos completar la solicitud. Intenta nuevamente."` preserving the
    entered email.
- **Sign-In Form (`/login`)**:
  - Fields: `email`, `password` (show/hide toggle).
  - Inline validation checks only non-empty/valid `email` and non-empty
    `password` (never password-complexity rules); displays ONLY a single generic
    Spanish banner on `401` (`"Credenciales inválidas."`, never alongside
    `"Tu sesión expiró. Inicia sesión nuevamente."`), and displays
    `"No pudimos completar la solicitud. Intenta nuevamente."` on `5xx` or
    network timeouts (preserving email input and distinct from `401`).
- **Establishment Selection (`/establishments`)**:
  - Header showing `"Selecciona tu establecimiento"` and a `"Cerrar sesión"`
    action button (which clears `active_establishment_id` via
    `DELETE /api/v1/diner/active-establishment` before local sign-out).
  - Real-time NFD search input + 2-column editorial `<table>`
    (`Establecimiento`, `Estado`) with table-row loading skeletons, full-row
    clickable/keyboard selection (via accessible native `<button>` inside each
    row), `"Abierto"` / `"Cerrado"` badges, and a subtle `"Actual"` badge on the
    currently active establishment when switching from `/`.
- **Active Establishment Home (`/`)**:
  - Header showing active venue name, `"Abierto"` or `"Cerrado"` badge,
    `"Cambiar establecimiento"` action (routes to `/establishments`), and
    `"Cerrar sesión"` button.
  - If `open === false`, renders explicit Spanish notice that the venue is
    currently closed.
  - Renders an informative Spanish placeholder panel
    (`"Catálogo disponible próximamente"` plus a brief notice that the menu
    will appear in a later release) with no fake dish items or cart controls.

## 5. Accessibility & Keyboard Behavior

- All interactive controls (establishment selection items, clear-search button,
  retry button, and sign-out action) MUST use native `<button>`/`<input>`
  elements reachable via `Tab`, activatable via `Enter`/`Space`, and styled
  with visible `focus-visible` indicators.
- Password visibility toggles MUST use `type="button"` so pressing `Enter`
  inside form fields submits the form rather than toggling visibility.
- Activating `"Limpiar búsqueda"` MUST return keyboard focus to the search
  input; field errors MUST bind `aria-invalid`/`aria-describedby`, and critical
  auth/network banners MUST use `role="alert"`.
- Icon-only buttons MUST expose Spanish `aria-label` attributes (e.g.,
  `"Mostrar contraseña"` / `"Ocultar contraseña"`). `"Abierto"` and `"Cerrado"`
  status badges MUST always convey state via visible text (never color alone)
  and maintain WCAG AA (`>= 4.5:1`) text contrast across badges and `#B45309`
  primary actions.
- All `framer-motion` transitions in the Diner Portal MUST respect user
  `prefers-reduced-motion` preferences (e.g., via root `MotionConfig
  reducedMotion="user"`).
