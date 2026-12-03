# AGENTS.md - Sistema Comedor Agent Guidelines

This file provides system instructions and rules for agents working across the repository.

## Frontend Governance: `impeccable` ("Porcelana & Azul Real")

When executing, planning, or reviewing any task affecting `frontend/`, agents MUST consult and enforce:
- Skill: [.agent/skills/impeccable/SKILL.md](.agent/skills/impeccable/SKILL.md)
- Product & Design Truth: [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md), and active surface briefs in `.impeccable/surfaces/`
- Rules: [.agents/rules/frontend.md](.agents/rules/frontend.md)
- Constitution Principle VI in [.specify/memory/constitution.md](.specify/memory/constitution.md)

### Key Enforcements for Vite SPA:
1. **Design Tokens ("Porcelana & Azul Real")**: Porcelain surface (`#F8FAFC`), Slate Ink shell/text (`#0F172A`), Royal Blue primary action (`#2563EB`, hover `#1D4ED8`), crisp cool borders (`#E2E8F0`), and semantic state tokens (`#16A34A` / `#166534` open, `#D97706` / `#92400E` delay, `#DC2626` / `#991B1B` error).
2. **Typography**: `DM Sans` for UI copy and headings, `IBM Plex Mono` (`tabular-nums`) for prices, order numbers, and timers. `Inter` is banned.
3. **Icons & Emojis**: `@phosphor-icons/react` exclusively. Zero emojis across all UI, markup, and code.
4. **Layout**: `min-h-[100dvh]` (never `h-screen`). Responsive CSS Grid collapsing cleanly to single column on mobile.
5. **Verification**: Enforce `.agent/skills/impeccable/reference/craft-floor.md` before UI edits, keep `impeccable hooks` enabled, and close surfaces with `critique`, `audit`, and `polish`.
