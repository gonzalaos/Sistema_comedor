---
version: 1
slug: "frontend-src-admin-adminworkspacepage-tsx"
primary_target: "frontend/src/admin/AdminWorkspacePage.tsx"
related_targets: ["frontend/src/staff/StaffLandingShell.tsx","frontend/src/App.tsx"]
---

# Surface Brief: Panel de Administración (/admin) — Navegación Lateral + Matriz Operativa

- **Scope**: `frontend/src/admin/AdminWorkspacePage.tsx` (and child modules under `frontend/src/admin/`), reusing shared primitives in `frontend/src/components/ui/`.
- **Mode**: `operate`
- **Build Path**: `code`
- **Audience & Job**: Administradores (`ADMIN`) de comedores institucionales, corporativos o universitarios gestionando el personal activo, roles operativos y horarios semanales de apertura/cierre de su establecimiento en español, con alta legibilidad y escalabilidad hacia módulos de Sprints 2–6.

## Direction contract

THESIS: El panel `/admin` opera como una consola administrativa escalable con navegación lateral persistente ("Navegación Lateral + Matriz Operativa"), evitando pestañas comprimidas o pantallas sobrecargadas al separar claramente las vistas operativas de Personal y Horarios mientras prepara espacio ordenado para los próximos sprints.

OWN-WORLD: Porcelana & Azul Real (`#F8FAFC` superficie base, `#FFFFFF` riel lateral y tarjetas con borde `1px solid #E2E8F0`, barra superior `#0F172A`, texto `#0F172A` y `#475569`, acción primaria `#2563EB` hover `#1D4ED8`, estados semánticos AA `#166534`, `#92400E`, `#DC2626`). Tipografía `DM Sans` para UI/títulos e `IBM Plex Mono` (`tabular-nums`) para horarios `HH:mm`, emails corporativos y credenciales temporales. Iconos exclusivamente con `@phosphor-icons/react`; cero emojis.

STORY: El administrador entra a `/admin`, ve de inmediato su comedor y su estado en vivo (`"Abierto"` / `"Cerrado"`), navega en un clic entre **Personal y roles** (nómina con cambio de rol en línea y alta con credencial única en pantalla) y **Días y horarios** (grilla `Lun–Dom` con validación inmediata), además de visibilizar los módulos próximos de Sprints 2–5.

FIRST VIEWPORT: `TopBar` (`64px`, `#0F172A`) con marca y `"Cerrar sesión"`; debajo en escritorio, grilla con riel lateral izquierdo (`260px`, `#FFFFFF`, tarjeta de sede + navegación activa y próximos sprints) — colapsable a barra/selector superior en móvil — y área de trabajo amplia con encabezado, acción primaria (`+ Dar de alta empleado` o `Guardar horarios`) y matriz/grilla principal en tarjeta `rounded-2xl`.

FORM: Navegación Lateral + Matriz Operativa (position 3 on dealt hand; seed:3fc60649a1b3f193).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## States, Ranges & Constraints

- **States required**: Loading skeletons (`animate-pulse motion-reduce:animate-none`), empty roster guidance (when only the admin exists), inline Spanish field errors (`openTime < closeTime`, duplicate personal email, malformed fields, last-admin protection), one-time credential reveal banner/panel with copy button and optional SMTP-warning notice, and success confirmation feedback.
- **Responsive**: Single-column collapse on `< md` (`min-h-[100dvh]`, horizontal scrollable/stacked roster cards on mobile, no horizontal overflow).
- **Anti-goals**: No perpetual animations, no modals as first choice (prefer inline progressive disclosure panels/drawers), no `DINER` role option, no plaintext passwords persisted or re-displayed after leaving the creation confirmation.
