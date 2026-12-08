# Frontend Design & Implementation Rules: impeccable ("Porcelana & Azul Real")

All frontend work in this repository (`frontend/src/**`) MUST strictly adhere to [.agent/skills/impeccable/SKILL.md](../../.agent/skills/impeccable/SKILL.md), [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), and active surface briefs in `.impeccable/surfaces/`.

## Mandatory Directives for Agents

1. **Visual World ("Porcelana & Azul Real")**:
   - Clean, welcoming, non-administrative Diner Portal paired with calm, high-legibility operational Staff views (`/kitchen`, `/counter`, `/admin`).
   - Surface background: `#F8FAFC` (porcelain); card surface: `#FFFFFF` with `1px solid #E2E8F0` borders.
   - Shell & primary ink: `#0F172A` (Slate-900); secondary text: `#475569`.
   - Primary action: `#2563EB` (Royal Blue, hover `#1D4ED8`).
   - Semantic status tokens: `#16A34A` / `#166534` (open/active), `#D97706` / `#92400E` (delay/warning), `#DC2626` / `#991B1B` (error/closed).
   - Neon, generic AI purple/blue gradients, and decorative glassmorphism are banned.

2. **Vite SPA Environment Adaptation**:
   - Standalone React 19 + Vite 6 SPA (`frontend/`). Omit Next.js-exclusive directives (`"use client"`, `RSC`).

3. **Typography Standards**:
   - UI & Headings: `DM Sans`.
   - Prices, Order Numbers & Timers: `IBM Plex Mono` with `font-variant-numeric: tabular-nums`.
   - `Inter` is strictly banned.

4. **Iconography & Anti-Emoji Policy**:
   - Use exclusively `@phosphor-icons/react`. Zero emojis anywhere in UI, code, or comments.

5. **Viewport Stability & Layout**:
   - Full-height containers MUST use `min-h-[100dvh]` (never `h-screen`).
   - Use CSS Grid (`grid grid-cols-1 md:grid-cols-12 ...`) collapsing cleanly to single column on mobile.

6. **Complete State Coverage & Accessibility**:
   - Loading skeletons, empty states with clear recovery actions, inline Spanish error messages, WCAG AA contrast (`>= 4.5:1`), and tactile `:active` feedback (`active:scale-[0.99] motion-reduce:active:scale-100`).

7. **Shared UI Primitives (`frontend/src/components/ui/`)**:
   - All forms, buttons, status pills, surface containers, and alerts MUST use `frontend/src/components/ui/`. Live catalog at `/design-system` in dev mode.

8. **Verification & Quality Gate**:
   - Read `.agent/skills/impeccable/reference/craft-floor.md` before any UI edit, keep `impeccable hooks` enabled, and close surfaces with `critique`, `audit`, and `polish`.

9. **Performance, Route Splitting & Query Caching**:
   - **Route Code-Splitting (`React.lazy`)**: Keep public auth entry pages (`/login`, `/register`, `/staff/login`) eager, and lazy-load all authenticated/role workspaces and secondary pages (`/admin`, `/kitchen`, `/counter`, `/establishments`, `/`, `/design-system`, and future feature routes) with `React.lazy` inside `<Suspense>` (`min-h-[100dvh] bg-[#F8FAFC]`) in `frontend/src/App.tsx`.
   - **Scoped TanStack Query `staleTime`**:
     - Use `staleTime: 0` for shared live/real-time views where external state changes must reflect immediately (e.g., diner `/establishments` open/closed status, live kitchen/counter order queues).
     - Use `staleTime: 30_000` for admin/management queries that mutate and update their own cache via `setQueryData` / `invalidateQueries` (e.g., `/admin` staff roster and operating hours) so tab switching stays instant.

10. **Operational Corner Radius (`/kitchen` & `/counter` only)**:
    - Operational service views (`/kitchen` and `/counter`) MUST share a sharper technical radius (`!rounded-lg` / `8px` on cards and containers, `!rounded-md` / `6px` on buttons, inputs, tabs, and filter controls) while preserving the rest of the system's standard `DESIGN.md` radii (`12px` / `16px`) on `/admin` and Diner Portal views.

11. **Form Inputs, Error Clearing & File Uploads (All Surfaces)**:
    - **Unified Input Anatomy**: Every `<input>`, `<textarea>`, and `<select>` across all pages and modals MUST match `FormInput.tsx` tokens (`label`: `text-xs font-semibold text-[#334155] mb-1.5`; field: `bg-[#F8FAFC] focus:bg-white border-[#CBD5E1] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]`).
    - **Synchronized Transitions**: All form controls MUST use `transition duration-150` (NEVER `transition-colors` or `transition-[colors,box-shadow]`) so `border-color`, `background-color`, and `box-shadow` (focus ring) transition together without stutter.
    - **Custom Styled `<select>` Controls**: NEVER rely on the browser's native dropdown arrow. Wrap every `<select>` in `<div className="relative">`, apply `min-h-[44px] w-full appearance-none pl-3.5 pr-10 py-2.5 border bg-[#F8FAFC] text-sm text-[#0F172A] focus:bg-white focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB] transition duration-150 cursor-pointer` (`rounded-xl` in `/admin` & diner views, `rounded-md` in `/kitchen` & `/counter`), and render `<CaretDown size={14} weight="bold" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#475569]" aria-hidden="true" />`.
    - **Numeric Inputs (`font-mono`)**: All numeric inputs (`type="number"` or `inputMode="decimal"`, e.g. stock, unit cost, recipe quantities, prices) MUST use `font-mono tabular-nums text-[13px]` (or `!text-[13px]` on `FormInput`) across all workspaces.
    - **Immediate Error Clearing**: Typing or changing any field MUST immediately clear its inline `fieldErrors[field]` (and stale form-level error banner when appropriate).
    - **Spanish File Uploads & Image Previews**: NEVER render unstyled native `<input type="file">` controls (which leak English `"Choose File"` / `"No file chosen"` and widen the clickable area). Hide the input with `className="sr-only"` and trigger it exclusively via a styled Spanish `<label htmlFor="...">` button (`"Seleccionar imagen"` / `"Cambiar imagen"`). Dish/media previews use `aspect-[4/3]` with `object-cover object-center` and concise Spanish format/size guidance.

12. **Page Header, Toolbar & Vertical Rhythm Standard (All Workspaces)**:
    - **Page Header on Porcelain Canvas**: Place `<h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">` and subtitle `<p className="mt-1 text-sm text-[#475569]">` directly on the `#F8FAFC` background (never inside a `SurfaceCard`), with header action buttons bottom-aligned to the subtitle (`flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between`) using consistent standard button sizing.
    - **Separated Toolbar**: Place search (`SearchInput`) and segmented filter controls (`inline-flex rounded-xl`/`rounded-lg border border-[#E2E8F0] bg-white p-1` with Slate Ink `#0F172A` active pills) directly on `#F8FAFC` without wrapping them in an extra white `SurfaceCard`, keeping `space-y-4` (`16px`) vertical spacing between header, toolbar, and main content.
    - **Filtered Table Rows (`divide-y`)**: NEVER put `transition-colors` on `<tr>` (or row wrappers) inside a `divide-y` container; when filtered rows re-appear, transitioning `border-color` from default `currentColor` (`#0F172A`) to `#E2E8F0` causes a brief black divider flash. Use `transition-[background-color] duration-150` (with explicit `border-[#E2E8F0]`) instead.
    - **Table Headers (`<thead>`)**: All data table column headers across every workspace MUST use uniform uppercase typography: `bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#475569]` with `border-b border-[#E2E8F0]`.
    - **Floating Toast Notifications (All Workspaces)**: Action outcome notifications (both success confirmations and action/save errors) across `/admin`, `/kitchen`, and future workspaces MUST render in the standard floating bottom-right stack (`fixed bottom-5 right-5 z-50 !m-0 w-[calc(100%-2.5rem)] max-w-sm space-y-2` — `!m-0` prevents Tailwind v4 parent `space-y-*` `margin-block-end` from shifting non-last-child toasts upward), each wrapped in `shadow-lg rounded-xl` using the shared `<AlertBanner>` primitive with `onDismiss`. Success toasts MUST include `role="status"` and auto-dismiss after ~3.5s; error toasts remain visible until manually dismissed or superseded by a new action. Keep `AlertBanner` inline ONLY for form/modal validation errors and full-screen data-load failures.
