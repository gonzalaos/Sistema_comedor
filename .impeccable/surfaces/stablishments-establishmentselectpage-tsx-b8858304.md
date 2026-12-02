---
version: 1
slug: "stablishments-establishmentselectpage-tsx-b8858304"
primary_target: "frontend/src/establishments/EstablishmentSelectPage.tsx"
related_targets: ["frontend/src/auth/LoginPage.tsx","frontend/src/design-system/DesignSystemPage.tsx"]
---

# Surface Brief: Portal Comensal Piloto

- **Scope**: `frontend/src/establishments/EstablishmentSelectPage.tsx`, `frontend/src/auth/LoginPage.tsx`, `frontend/src/design-system/DesignSystemPage.tsx`, and shared primitives in `frontend/src/components/ui/`.
- **Mode**: `operate`
- **Build Path**: `code` (matched against `.impeccable/mocks/decision/assigned.html`)
- **Audience & Job**: Comensales institucionales, corporativos o universitarios que necesitan iniciar sesión y seleccionar su comedor en segundos durante el horario pico, preservando toda la lógica de autenticación, RBAC y tests actuales.

## Direction contract

THESIS: Cada comedor y sesión opera como una credencial institucional viva ("Credencial de Comedor"), reemplazando los portales genéricos de delivery o estética editorial cálida por señalización clara de código, estado de turno y acceso inmediato.

OWN-WORLD: Superficie mineral clara (`#F7F8FA`), barra superior azul cobalto (`#16325B`) con borde de acento (`#2563EB`), tarjetas blancas (`#FFFFFF`) con bordes `1px solid #E2E8F0` y altura fija escaneable, tipografía `IBM Plex Sans` para interfaz y `IBM Plex Mono` (`tabular-nums`) para códigos de sede, estados y cifras, más colores semánticos estrictos (`#059669` abierto/activo, `#D97706` demora/alta demanda, `#DC2626` error/cerrado). Sin emojis; iconos con `@phosphor-icons/react`.

STORY: El comensal entra, identifica en el acto su sede activa en la Credencial de Comedor del encabezado o busca/filtra su comedor por nombre o código en celdas escaneables, y accede o confirma su turno sin fricción ni pasos decorativos.

FIRST VIEWPORT: Encabezado fijo azul cobalto (`64px`) con marca "SISTEMA COMEDOR", la Credencial de Comedor activa (código mono `COM-01`, nombre, badge de estado) y acción de cambio rápido; debajo, área de trabajo centrada con barra de búsqueda de sedes y grilla de celdas escaneables de altura fija (`142px` en desktop, columna única en móvil) o formulario de acceso limpio con borde superior cobalto (`4px solid #16325B`) y botón primario `#2563EB`.

FORM: Credencial de Comedor (candidate 4, seed:fbd46e2625169e3b). Raised from `ikeda-datamatics` (alineación monospace tabular estricta para códigos y cifras), `pop-culture-shelf-doujin-event-catalog` (celdas de altura fija orientadas a código corto y estado) y `notation-diagram-systems-labanotation` (alineación vertical estricta en controles y filas).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
