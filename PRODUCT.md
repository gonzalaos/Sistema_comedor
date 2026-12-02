# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Comensal (`DINER`)**: Personas que almuerzan o consumen en comedores institucionales, corporativos o universitarios; se registran, seleccionan su establecimiento, consultan el menú, realizan pedidos y pagan de forma ágil.
- **Chef (`CHEF`)**: Personal de cocina operando en `/kitchen` (KDS) que recibe comandas en tiempo real y gestiona estados de preparación bajo presión operativa.
- **Encargado de mostrador (`COUNTER_MANAGER`)**: Personal de despacho operando en `/counter` que valida entregas y retiros de pedidos listos.
- **Administrador (`ADMIN`)**: Responsable del comedor operando en `/admin` que gestiona inventario/ingredientes, recetas, menú, empleados y reportes por establecimiento.

## Product Purpose

Sistema Comedor digitaliza de punta a punta el ciclo de pedido, pago, preparación en cocina, despacho en mostrador y control de stock para comedores institucionales, corporativos y universitarios. El éxito significa que los comensales ordenan sin fricción ni filas innecesarias, la cocina y el mostrador operan sin ambigüedades en tiempo real, y cada venta descuenta el stock real por receta de forma exacta.

## Positioning

A diferencia de apps genéricas de delivery o menú digital, Sistema Comedor integra en una sola plataforma multi-establecimiento el portal de comensales con la operación en tiempo real de cocina (`/kitchen`), mostrador (`/counter`) y administración (`/admin`), garantizando descuento atómico de inventario por receta únicamente ante pagos aprobados.

## Operating Context

- **Portales separados**: Portal de Comensal (`/login`, `/register`, `/establishments`, `/`) y Portal de Staff (`/staff/login`, `/admin`, `/kitchen`, `/counter`) sin auto-registro público para empleados.
- **Entornos de uso**: Navegadores móviles/desktop para comensales en horario pico; pantallas dedicadas o tablets en cocina y mostrador con alta exigencia de legibilidad rápida.
- **Idioma**: Copy 100% en español.

## Capabilities and Constraints

- **Stack existente**: Monorepo con `frontend/` (React 19, Vite 6, TypeScript, Tailwind CSS v4, React Router v7, TanStack Query, `@phosphor-icons/react`, `framer-motion`, Vitest + React Testing Library) y `backend/` (Java Spring Boot modular monolith).
- **Aislamiento y RBAC**: Aislamiento estricto por `establishment_id` y control de acceso por rol (`DINER`, `CHEF`, `COUNTER_MANAGER`, `ADMIN`).
- **Integridad transaccional**: Integración con Mercado Pago; el stock de ingredientes por receta se descuenta únicamente en transacción ACID tras pago aprobado.
- **Calidad y pruebas**: TDD obligatorio (Vitest + React Testing Library en frontend; JUnit 5 + Mockito en backend).
- **Cero emojis**: Prohibido el uso de emojis en UI, markup o código.
- **Sistema visual vigente**: Sistema de diseño **Porcelana & Azul Real** documentado en `DESIGN.md` y gobernado mediante la skill `impeccable` (`.agent/skills/impeccable/SKILL.md`).

## Brand Commitments

- **Nombre**: Sistema Comedor.
- **Tono de voz**: Claro, cercano y operativo en español.
- **Activos previos**: Sin logotipo ni activos gráficos previos comprometidos (por definir si se crean más adelante).

## Evidence on Hand

- Especificaciones funcionales y backlogs por rol en `Documentos/` (`Backlog_Comensal.md`, `Backlog_Chef.md`, `Backlog_Encargado.md`, `Backlog_Administrador.md`) y `specs/`.
- Rutas y flujos base implementados en `frontend/src/App.tsx`.
- No se deben fabricar métricas, testimonios ni datos comerciales inexistentes.

## Product Principles

1. **Claridad operativa sobre adorno**: En cocina, mostrador y pedidos en hora pico, la legibilidad y la jerarquía de estado mandan.
2. **Aislamiento y seguridad sin fricción**: Separar claramente portales y permisos de rol sin confundir al comensal ni al staff.
3. **Integridad de datos en cada acción**: Reflejar estados reales de stock, pedidos y pagos con feedback explícito (skeletons, empty states y errores accionables en español).

## Accessibility & Inclusion

- Contraste mínimo WCAG AA en todas las superficies, especialmente en vistas operativas (`/kitchen`, `/counter`) pensadas para lectura rápida a distancia o en entornos con iluminación variable.
- Estados de carga, vacío y error claros y navegables por teclado.
