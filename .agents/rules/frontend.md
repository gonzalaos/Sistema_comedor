# Frontend Design & Implementation Rules: design-taste-frontend-v1

All frontend work in this repository (`frontend/src/**`) MUST strictly adhere to the guidelines established in [.agents/skills/design-taste-frontend-v1/SKILL.md](../../.agents/skills/design-taste-frontend-v1/SKILL.md).

## Mandatory Directives for Agents

1. **Active Baseline Calibration**:
   - `DESIGN_VARIANCE: 8` (Asymmetric layout on desktop, split screens 50/50, clean white-space; aggressive collapse to single column `w-full px-4` on `< 768px`).
   - `MOTION_INTENSITY: 6` (Fluid micro-physics, spring physics `type: "spring", stiffness: 100, damping: 20`, perpetual micro-interactions).
   - `VISUAL_DENSITY: 4` (Generous padding, clean borders, airy presentation).

2. **Vite SPA Environment Adaptation**:
   - This project is a standalone React 19 + Vite 6 SPA (`frontend/`).
   - Omit Next.js-exclusive directives (`"use client"`, React Server Components `RSC`).
   - Never assume libraries exist: always check `frontend/package.json` before importing.

3. **Color Palette & Visual Tokens**:
   - Surface background: `#FAF9F6` (warm stone/cream).
   - Primary text: `#18181B` (`zinc-900`, pure black `#000000` is banned).
   - Primary accent: `#B45309` (warm terracotta/amber, saturation strictly `< 80%`).
   - Neon, AI-purple/blue gradients, and generic glowing boxes are banned.
   - Use Bento 2.0 surfaces: `rounded-[2rem]` to `rounded-[2.5rem]` with wide-spreading diffusion shadows (`shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]`).

4. **Typography Standards**:
   - Headings & Titles: `Outfit` (`font-serif` or `font-heading`).
   - Body & Paragraphs: `Plus Jakarta Sans` (`font-sans`).
   - `Inter` is strictly banned.

5. **Iconography & Anti-Emoji Policy**:
   - Use exclusively `@phosphor-icons/react` or `@radix-ui/react-icons`.
   - Emojis are strictly banned anywhere in UI, code, or comments.

6. **Viewport Stability & Layout**:
   - Full-height containers MUST use `min-h-[100dvh]` (never `h-screen`).
   - Grid over Flex-Math: use CSS Grid (`grid grid-cols-1 md:grid-cols-2 gap-6`).

7. **Complete State Coverage & Tactile Feedback**:
   - Implement loading skeletons, empty states with clear recovery actions, and inline Spanish error messages.
   - Interactive buttons must provide tactile feedback on `:active` (`active:scale-[0.98]`).

8. **Pre-Flight Verification**:
   - Before completing any frontend task, verify the implementation against Section 10 of `design-taste-frontend-v1/SKILL.md`.

9. **Shared UI Primitives (`frontend/src/components/ui/`)**:
   - All form inputs (`FormInput`, `PasswordInput`), buttons (`PrimaryButton`, `SecondaryButton`), status pills (`StatusBadge`), surface containers (`SurfaceCard`), and alert/status banners (`AlertBanner`) MUST use the shared primitives in `frontend/src/components/ui/` rather than duplicating Tailwind class strings across Diner Portal and Staff Portal pages.
   - Live visual reference: in development (`import.meta.env.DEV`), all tokens and primitives are rendered at `/design-system`.

10. **Iconography, Button Matrix & View Modes**:
   - **Icon Library**: `@phosphor-icons/react` exclusively (zero emojis).
   - **Button Icon Rules**:
     - Primary submit/navigation CTAs (e.g., `"Ingresar"`, `"Crear cuenta"`): `ArrowRight` (`size={16}`, `weight="bold"`) on the right.
     - Retry / refresh actions (e.g., `"Reintentar"`): `ArrowClockwise` (`size={16}`) on the left.
     - Sign-out actions (`"Cerrar sesión"`): `SignOut` (`size={16}`) on the left.
     - Password visibility toggle: `Eye` / `EyeSlash` (`size={18}`).
     - Cancel / secondary text-only actions: no icon required unless clarifying direction (`ArrowLeft`).
   - **View Modes**:
     - **Standard / Management / Form Views** (`/login`, `/register`, `/staff/login`, `/establishments`, `/admin`, dish creation): uniform warm editorial tokens (`#FAF9F6`, `#18181B`, `#B45309`, `rounded-xl`, `rounded-[2rem]`).
     - **Real-Time Operational Views** (Chef KDS `/kitchen`, Counter Dispatch `/counter`): reuse the exact same `components/ui/` primitives, while allowing higher-density layouts and subtle role-specific status accents without perpetual animations.
