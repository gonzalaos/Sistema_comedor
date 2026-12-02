# Frontend Design & Implementation Rules: impeccable ("Credencial de Comedor")

All frontend work in this repository (`frontend/src/**`) MUST strictly adhere to [.agent/skills/impeccable/SKILL.md](../../.agent/skills/impeccable/SKILL.md), [PRODUCT.md](../../PRODUCT.md), the active direction contracts in `.impeccable/surfaces/`, and `DESIGN.md` (once generated).

## Mandatory Directives for Agents

1. **Visual World ("Credencial de Comedor")**:
   - Operate-first institutional dining identity: every establishment and active session renders a clear, scannable **Credencial de Comedor** (establishment code, live service status, quick switch) in the shell header.
   - Surface background: `#F7F8FA` (mineral white); card surface: `#FFFFFF` with `1px solid #E2E8F0` borders.
   - Shell & structural header: `#16325B` (Cobalt Ink) with `#2563EB` accent border/focus.
   - Primary text: `#0F172A` (`slate-900`, pure `#000000` is banned).
   - Semantic status tokens: `#059669` (active/open), `#D97706` (high demand/delay), `#DC2626` (error/closed).
   - Neon, generic AI purple/blue gradients, and decorative glassmorphism are banned.

2. **Vite SPA Environment Adaptation**:
   - This project is a standalone React 19 + Vite 6 SPA (`frontend/`).
   - Omit Next.js-exclusive directives (`"use client"`, React Server Components `RSC`).
   - Never assume libraries exist: always check `frontend/package.json` before importing.

3. **Typography Standards**:
   - UI & Headings: `IBM Plex Sans`.
   - Codes, Prices, Order Numbers & Timers: `IBM Plex Mono` with `font-variant-numeric: tabular-nums`.
   - `Inter` is strictly banned.

4. **Iconography & Anti-Emoji Policy**:
   - Use exclusively `@phosphor-icons/react`.
   - Emojis are strictly banned anywhere in UI, code, or comments.
   - Button Icon Rules:
     - Primary submit/navigation CTAs: `ArrowRight` (`size={16}`, `weight="bold"`) on the right.
     - Retry / refresh actions: `ArrowClockwise` (`size={16}`) on the left.
     - Sign-out actions: `SignOut` (`size={16}`) on the left.
     - Password visibility toggle: `Eye` / `EyeSlash` (`size={18}`).

5. **Viewport Stability & Layout**:
   - Full-height containers MUST use `min-h-[100dvh]` (never `h-screen`).
   - Grid over Flex-Math: use CSS Grid (`grid grid-cols-1 md:grid-cols-2 ...`) with strict vertical baseline alignment.

6. **Complete State Coverage & Tactile Feedback**:
   - Implement loading skeletons, empty states with clear recovery actions, and inline Spanish error messages.
   - Interactive buttons must provide tactile feedback on `:active` (`active:scale-[0.98]`).
   - Zero distracting perpetual animations in operational views (`/kitchen`, `/counter`).

7. **Shared UI Primitives (`frontend/src/components/ui/`)**:
   - All form inputs (`FormInput`, `PasswordInput`), buttons (`PrimaryButton`, `SecondaryButton`), status pills (`StatusBadge`), surface containers (`SurfaceCard`), and alert/status banners (`AlertBanner`) MUST use the shared primitives in `frontend/src/components/ui/` rather than duplicating Tailwind class strings across Diner Portal and Staff Portal pages.
   - Live visual reference: in development (`import.meta.env.DEV`), all tokens and primitives are rendered at `/design-system`.

8. **Verification & Quality Gate**:
   - Read `.agent/skills/impeccable/reference/craft-floor.md` before any UI edit.
   - Keep `impeccable hooks` enabled and resolve findings.
   - Close each surface with `impeccable critique`, `audit`, and `polish`, and keep `DESIGN.md` updated.
