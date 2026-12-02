---
name: Sistema Comedor — Credencial de Comedor
description: Sistema de diseño operativo e institucional para comedores multi-establecimiento.
colors:
  mineral: "#F7F8FA"
  surface-card: "#FFFFFF"
  cobalt-ink: "#16325B"
  cobalt-primary: "#2563EB"
  cobalt-primary-hover: "#1D4ED8"
  ink-primary: "#0F172A"
  ink-secondary: "#475569"
  border-crisp: "#E2E8F0"
  border-input: "#CBD5E1"
  status-open: "#059669"
  status-warning: "#D97706"
  status-error: "#DC2626"
typography:
  display:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  heading:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  mono:
    fontFamily: "'IBM Plex Mono', monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    fontFeature: "tabular-nums"
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.cobalt-primary}"
    textColor: "{colors.surface-card}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.cobalt-primary-hover}"
  button-secondary:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  surface-card:
    backgroundColor: "{colors.surface-card}"
    rounded: "{rounded.lg}"
  form-input:
    backgroundColor: "#F8FAFC"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
---

## Overview

Sistema Comedor adopta el lenguaje visual **Credencial de Comedor**: una interfaz operativa diurna inspirada en credenciales y señalética institucional. Prioriza lectura inmediata en hora pico, códigos tabulares claros por sede y separación inequívoca entre el portal de comensales y las vistas de staff.

## Colors

- **Superficie base**: Mineral White (`#F7F8FA`) para evitar deslumbramiento bajo luz de comedor o mostrador.
- **Shell institucional**: Cobalt Ink (`#16325B`) en el encabezado superior con borde inferior de acento (`3px solid #2563EB`).
- **Acción primaria**: Electric Cobalt (`#2563EB`, hover `#1D4ED8`).
- **Texto**: Slate-900 (`#0F172A`) para lectura principal y `#475569` para metadatos y subtítulos. Prohibido `#000000`.
- **Semántica estricta**: `#059669` (abierto / activo), `#D97706` (demora / advertencia), `#DC2626` (error / cerrado).

## Typography

- **UI y títulos**: `IBM Plex Sans` (`400`, `500`, `600`, `700`), con tracking `-0.02em` en encabezados.
- **Datos tabulares**: `IBM Plex Mono` con `font-variant-numeric: tabular-nums` exclusivamente para códigos de establecimiento (`COM-01`), precios, números de orden, conteos y temporizadores.
- **Prohibiciones**: `Inter` está prohibida.

## Layout

- Contenedores de altura completa usan `min-h-[100dvh]` (nunca `h-screen`).
- Encabezado institucional fijo de `64px` (`h-16`) con la Credencial de Comedor activa.
- Grillas CSS responsive (`grid-cols-1 md:grid-cols-12` en acceso; tabla de ancho completo en selección de sedes) que colapsan a una sola columna en móvil.

## Elevation & Depth

- Jerarquía basada en contraste de superficie (`#F7F8FA` vs `#FFFFFF`) y bordes nítidos `1px solid #E2E8F0`.
- Sombra sutil en tarjetas: `0 1px 3px rgba(15, 23, 42, 0.06)`. Prohibidas las sombras de halo neón, glassmorphism decorativo o bordes laterales de un solo lado en cajas redondeadas.

## Shapes

- Botones e inputs: `rounded-lg` (`8px`).
- Tarjetas y contenedores de tabla: `rounded-xl` (`12px`).
- Badges de estado: `rounded-full` (`9999px`).

## Components

Todas las pantallas deben consumir las primitivas compartidas en `frontend/src/components/ui/`:
- `PrimaryButton`, `SecondaryButton`
- `FormInput`, `PasswordInput`
- `SurfaceCard`, `StatusBadge`, `AlertBanner`
- Catálogo vivo en `/design-system` (modo desarrollo).

## Do's and Don'ts

- **Do**: Usar `@phosphor-icons/react` de forma consistente, mantener `tabular-nums` en códigos y cifras, y cubrir siempre estados de carga (skeleton), vacío y error en español.
- **Don't**: No usar emojis en UI ni código, no agregar kickers/eyebrows sobre títulos, no duplicar estilos de botones/inputs fuera de `components/ui/`, y no usar animaciones perpetuas en vistas operativas (`/kitchen`, `/counter`).
