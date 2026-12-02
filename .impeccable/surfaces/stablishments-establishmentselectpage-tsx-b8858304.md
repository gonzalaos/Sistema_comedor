---
version: 1
slug: "stablishments-establishmentselectpage-tsx-b8858304"
primary_target: "frontend/src/establishments/EstablishmentSelectPage.tsx"
related_targets: ["frontend/src/auth/LoginPage.tsx","frontend/src/design-system/DesignSystemPage.tsx"]
---

# Surface Brief: Portal Comensal — Mesa de Mediodía

- **Scope**: `frontend/src/establishments/EstablishmentSelectPage.tsx`, `frontend/src/auth/LoginPage.tsx`, `frontend/src/design-system/DesignSystemPage.tsx`, and shared primitives in `frontend/src/components/ui/`.
- **Mode**: `operate`
- **Build Path**: `code` (matched against `.impeccable/mocks/decision/assigned-r3.html`)
- **Audience & Job**: Comensales que almuerzan o consumen en comedores institucionales, universitarios o corporativos y buscan un portal cálido, cercano y rápido (menos administrativo), manteniendo intacta la lógica de autenticación, RBAC y tests.

## Direction contract

THESIS: El Portal Comensal funciona como una "Mesa de Mediodía" cercana y gastronómica, reemplazando la jerga y estética administrativa por un tono hospitalario, lino cálido, espresso suave y verde albahaca.

OWN-WORLD: Superficie lino cálido (`#FAF8F5`), barra superior espresso (`#2C2623`) sin peso burocrático, tarjetas blancas amplias (`#FFFFFF`, `rounded-2xl`) con bordes suaves (`#EAE4DC`), texto espresso (`#2C2623`) y secundario (`#6B5E57`), acento primario albahaca (`#15803D`, hover `#166534`), tipografía `DM Sans` para interfaz y `IBM Plex Mono` (`tabular-nums`) reservada solo para cifras/precios cuando corresponda. Sin emojis; iconos con `@phosphor-icons/react`.

STORY: El comensal entra, siente una bienvenida cercana ("¿Dónde almorzamos hoy?"), inicia sesión o elige su comedor por nombre y estado claro ("Abierto" / "Cerrado") sin códigos fríos ni fricción administrativa.

FIRST VIEWPORT: Encabezado espresso (`68px`) limpio con marca "Sistema Comedor" y sede activa amigable; debajo, en móvil el formulario de acceso aparece primero (`order-1 md:order-2`) junto a una bienvenida cálida y directa, o el listado amplio de comedores en tarjetas suaves.

FORM: Mesa de Mediodía (steered diner direction, seed:73433bd75169fbe7).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
