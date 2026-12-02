# AGENTS.md - Sistema Comedor Agent Guidelines

This file provides system instructions and rules for agents working across the repository.

## Frontend Governance: `impeccable` ("Credencial de Comedor")

When executing, planning, or reviewing any task affecting `frontend/`, agents MUST consult and enforce:
- Skill: [.agent/skills/impeccable/SKILL.md](.agent/skills/impeccable/SKILL.md)
- Product & Design Truth: [PRODUCT.md](PRODUCT.md), active surface briefs in `.impeccable/surfaces/`, and `DESIGN.md` (once documented)
- Rules: [.agents/rules/frontend.md](.agents/rules/frontend.md)
- Constitution Principle VI in [.specify/memory/constitution.md](.specify/memory/constitution.md)

### Key Enforcements for Vite SPA:
1. **Design Tokens ("Credencial de Comedor")**: Mineral white surface (`#F7F8FA`), Cobalt Ink shell/header (`#16325B`), Electric Cobalt primary action (`#2563EB`), slate-900 text (`#0F172A`), crisp `1px` borders (`#E2E8F0`), and semantic state tokens (`#059669` active/open, `#D97706` delay/rush, `#DC2626` error/closed).
2. **Typography**: `IBM Plex Sans` for UI copy and headings, `IBM Plex Mono` (`tabular-nums`) for establishment codes, order numbers, prices, and timers. `Inter` is banned.
3. **Icons & Emojis**: `@phosphor-icons/react` exclusively. Zero emojis across all UI, markup, and code.
4. **Layout**: `min-h-[100dvh]` (never `h-screen`). Responsive CSS Grid collapsing cleanly to single column on mobile.
5. **Verification**: Enforce `.agent/skills/impeccable/reference/craft-floor.md` before UI edits, keep `impeccable hooks` enabled, and close surfaces with `critique`, `audit`, and `polish`.
