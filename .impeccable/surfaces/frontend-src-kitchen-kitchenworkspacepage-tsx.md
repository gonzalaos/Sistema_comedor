---
version: 1
slug: "frontend-src-kitchen-kitchenworkspacepage-tsx"
primary_target: "frontend/src/kitchen/KitchenWorkspacePage.tsx"
related_targets: ["frontend/src/App.tsx"]
---

# Surface Brief: Espacio de Cocina (/kitchen) — Buscador Central + Píldoras de Estado

- **Scope**: `frontend/src/kitchen/KitchenWorkspacePage.tsx`, reusing shared primitives in `frontend/src/components/ui/`.
- **Mode**: `operate`
- **Build Path**: `code`
- **Audience & Job**: Personal de cocina (`CHEF`) consultando en tiempo real el catálogo de ingredientes activos y detectando faltantes (`Sin stock`) sin fricción visual.

## Direction contract

THESIS: `/kitchen` libera el ancho completo eliminando la barra lateral izquierda y consolidando la navegación en la barra superior Pizarra (`#0F172A`), poniendo al frente un buscador protagonista y píldoras de disponibilidad (`Todos`, `Disponibles`, `Sin stock`) sobre la tabla operativa.

OWN-WORLD: Porcelana & Azul Real (`#F8FAFC` superficie base, `#FFFFFF` tarjetas con borde `1px solid #E2E8F0`, barra superior `#0F172A`, texto `#0F172A` y `#475569`, acción/estado activo `#2563EB`, estados semánticos AA `#166534` / `#DCFCE7` y `#991B1B` / `#FEF2F2`). Tipografía `DM Sans` + `IBM Plex Mono` (`tabular-nums`). Iconos exclusivamente con `@phosphor-icons/react`; cero emojis.

STORY: El chef entra a `/kitchen`, ve su establecimiento y estado en la barra superior, busca cualquier ingrediente en 1 segundo o filtra con un clic entre `Todos`, `Disponibles` y `Sin stock`.

FIRST VIEWPORT: `TopBar` (`#0F172A`) con marca, tabs de cocina (`Ingredientes` activo + `Recetas` y `Pedidos` próximos), estado del comedor y `"Cerrar sesión"`; debajo, tarjeta hero de búsqueda + píldoras de estado y tabla de 3 columnas (`Ingrediente`, `Stock`, `Estado`).

FORM: Buscador Central + Píldoras de Estado (`seed:995dec2bc80b894b`).

FINISH: `impeccable detect --json` limpio, Vitest + Vite build verde, sin costos ni mutaciones expuestas al chef.

## States, Ranges & Constraints

- **States required**: Loading skeleton (`kitchen-loading-skeleton`), empty state con recuperación si hay filtro/búsqueda activa, error banner con `"Reintentar"`, y `staleTime: 0`.
- **Anti-goals**: Sin costos unitarios, sin lotes de compra, sin botones de creación/edición/ajuste, sin animaciones perpetuas en cocina.
