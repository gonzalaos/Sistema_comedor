---
version: 1
slug: "stablishments-establishmentselectpage-tsx-b8858304"
primary_target: "frontend/src/establishments/EstablishmentSelectPage.tsx"
related_targets: ["frontend/src/auth/LoginPage.tsx","frontend/src/design-system/DesignSystemPage.tsx"]
---

# Surface Brief: Portal Comensal — Porcelana & Azul Real

- **Scope**: `frontend/src/establishments/EstablishmentSelectPage.tsx`, `frontend/src/auth/LoginPage.tsx`, `frontend/src/design-system/DesignSystemPage.tsx`, and shared primitives in `frontend/src/components/ui/`.
- **Mode**: `operate`
- **Build Path**: `code`
- **Audience & Job**: Comensales que almuerzan o consumen en comedores institucionales, universitarios o corporativos y buscan un portal luminoso, limpio y rápido (libre de jerga administrativa), manteniendo intacta la lógica de autenticación, RBAC y tests.

## Direction contract

THESIS: El Portal Comensal adopta el lenguaje visual "Porcelana & Azul Real": luminoso, limpio y cercano, reemplazando la jerga administrativa por un flujo directo sobre porcelana clara, tinta pizarra y acento azul real.

OWN-WORLD: Superficie porcelana (`#F8FAFC`), barra superior pizarra (`#0F172A`) limpia y sobria, tarjetas blancas (`#FFFFFF`, `rounded-2xl`) con bordes nítidos (`#E2E8F0`), texto pizarra (`#0F172A`) y secundario (`#475569`), acento primario azul real (`#2563EB`, hover `#1D4ED8`), estados semánticos WCAG AA (`#166534` abierto, `#92400E` demora, `#DC2626` cerrado/error), tipografía `DM Sans` para interfaz y `IBM Plex Mono` (`tabular-nums`) reservada para precios, números de orden y temporizadores. Sin emojis; iconos exclusivamente con `@phosphor-icons/react`.

STORY: El comensal entra, siente una bienvenida clara y directa, inicia sesión o elige su comedor por nombre y estado visible ("Abierto" / "Cerrado") sin códigos fríos ni fricción administrativa.

FIRST VIEWPORT: Encabezado pizarra (`#0F172A`) limpio con marca "Sistema Comedor" y sede activa amigable; debajo, en móvil el formulario de acceso aparece primero (`order-1 md:order-2`) junto a una bienvenida directa, o el listado amplio de comedores en tarjetas blancas nítidas.

FORM: Porcelana & Azul Real (unified system documented in `DESIGN.md`).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
