# AGENTS.md - Sistema Comedor Agent Guidelines

This file provides system instructions and rules for agents working across the repository.

## Frontend Governance: `design-taste-frontend-v1`

When executing, planning, or reviewing any task affecting `frontend/`, agents MUST consult and enforce:
- Skill: [.agents/skills/design-taste-frontend-v1/SKILL.md](.agents/skills/design-taste-frontend-v1/SKILL.md)
- Rules: [.agents/rules/frontend.md](.agents/rules/frontend.md)
- Constitution Principle VI in [.specify/memory/constitution.md](.specify/memory/constitution.md)

### Key Enforcements for Vite SPA:
1. **Design Tokens**: Warm light editorial palette (`#FAF9F6` surface, `#18181B` text, `#B45309` singular terracotta/amber accent).
2. **Typography**: `Outfit` for titles, `Plus Jakarta Sans` for body copy. `Inter` is banned.
3. **Icons & Emojis**: `@phosphor-icons/react` exclusively. Zero emojis across all UI, markup, and code.
4. **Layout**: `min-h-[100dvh]` (never `h-screen`). 50/50 split layout on `md:` collapsing to single column on mobile.
5. **Pre-Flight**: Run Section 10 checklist of `design-taste-frontend-v1` before considering any UI task complete.
