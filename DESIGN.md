---
name: Sistema Comedor — Porcelana & Azul Real
description: Sistema de diseño limpio y amigable para comensales, con claridad operativa para cocina y mostrador.
colors:
  porcelain: "#F8FAFC"
  surface-card: "#FFFFFF"
  slate-ink: "#0F172A"
  slate-muted: "#475569"
  royal: "#2563EB"
  royal-deep: "#1D4ED8"
  border-cool: "#E2E8F0"
  border-input: "#CBD5E1"
  status-open: "#166534"
  status-warning: "#92400E"
  status-error: "#DC2626"
typography:
  display:
    fontFamily: "'DM Sans', sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  heading:
    fontFamily: "'DM Sans', sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "'DM Sans', sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  mono:
    fontFamily: "'IBM Plex Mono', monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    fontFeature: "tabular-nums"
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.royal}"
    textColor: "{colors.surface-card}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.royal-deep}"
  button-secondary:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.slate-ink}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  surface-card:
    backgroundColor: "{colors.surface-card}"
    rounded: "{rounded.lg}"
  form-input:
    backgroundColor: "{colors.porcelain}"
    textColor: "{colors.slate-ink}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
---

## Overview

Sistema Comedor adopta el lenguaje visual **Porcelana & Azul Real**: un portal luminoso, limpio y cercano para comensales (libre de jerga administrativa), combinado con claridad operativa para cocina, mostrador y administración.

## Colors

- **Superficie base**: Porcelana (`#F8FAFC`).
- **Encabezado y tinta principal**: Pizarra (`#0F172A`) y secundario (`#475569`). Prohibido `#000000`.
- **Acción primaria**: Azul Real (`#2563EB`, hover `#1D4ED8`).
- **Semántica AA**: `#166534` (abierto / activo), `#92400E` (demora / advertencia), `#DC2626` / `#991B1B` (error / cerrado).

## Typography

- **UI y títulos**: `DM Sans` (`400`, `500`, `600`, `700`), tracking `-0.02em` en encabezados.
- **Datos tabulares**: `IBM Plex Mono` con `tabular-nums` únicamente para precios, números de orden y temporizadores.
- **Prohibiciones**: `Inter` está prohibida.

## Layout

- Contenedores de altura completa usan `min-h-[100dvh]` (nunca `h-screen`).
- Grillas CSS responsive (`grid-cols-1 md:grid-cols-12` en acceso, priorizando el formulario arriba en móvil con `order-1 md:order-2`).
- **Cabeceras y barras de herramientas en paneles (`/admin`, `/kitchen`, `/counter`)**: título `text-2xl font-bold tracking-tight` + subtítulo `mt-1 text-sm text-[#475569]` directamente sobre `#F8FAFC` (sin tarjeta envolvente), acciones alineadas a la base del subtítulo (`sm:items-end`), buscador y filtros segmentados (`#0F172A` activo) separados sobre `#F8FAFC`, y ritmo vertical uniforme `space-y-4` (`16px`).

## Elevation & Depth

- Contraste de superficie (`#F8FAFC` vs `#FFFFFF`), bordes nítidos `1px solid #E2E8F0` y sombra suave `0 2px 10px rgba(15, 23, 42, 0.04)`.

## Shapes

- Botones e inputs: `rounded-xl` (`12px`) en `/admin` y Portal Comensal; `!rounded-md` (`6px`) en vistas operativas (`/kitchen` y `/counter`).
- Tarjetas: `rounded-2xl` (`16px`) en `/admin` y Portal Comensal; `!rounded-lg` (`8px`) en vistas operativas (`/kitchen` y `/counter`).
- Badges de estado: `rounded-full` (`9999px`).

## Components

Todas las pantallas consumen las primitivas compartidas en `frontend/src/components/ui/`: `PrimaryButton`, `SecondaryButton`, `FormInput`, `PasswordInput`, `SurfaceCard`, `StatusBadge` y `AlertBanner`. Catálogo vivo en `/design-system`.

- Todos los `<input>`, `<textarea>` y `<select>` (incluyendo modals) usan `transition duration-150` para sincronizar borde y `focus:ring-1`, y limpian sus errores inline inmediatamente al escribir.
- Todos los `<select>` ocultan la flecha nativa con `appearance-none`, usan `min-h-[44px] pl-3.5 pr-10 py-2.5 cursor-pointer` (`rounded-xl` en `/admin`/Comensal, `rounded-md` en `/kitchen`/`/counter`) e incluyen `<CaretDown size={14} weight="bold" />` posicionado con `pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#475569]`.
- Todos los inputs numéricos (`type="number"` o `inputMode="decimal"`, como stock, costos, cantidades de receta y precios) usan `font-mono tabular-nums text-[13px]` (`!text-[13px]` en `FormInput`) en todas las pantallas.
- **Cabeceras de tablas (`<thead>`)**: todas las tablas del sistema usan tipografía uniforme en mayúscula `bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#475569]` con borde inferior `border-b border-[#E2E8F0]`.
- La carga de archivos/fotos oculta el `<input type="file">` nativo con `sr-only` y usa un botón `<label>` en español (`"Seleccionar imagen"` / `"Cambiar imagen"`), con vista previa `aspect-[4/3]` (`object-cover object-center`).
- **Notificaciones flotantes (toasts) en `/admin`, `/kitchen` y futuras vistas**: todas las notificaciones de resultado de acción (éxitos y errores de guardado/acción) se apilan en `fixed bottom-5 right-5 z-50 !m-0 w-[calc(100%-2.5rem)] max-w-sm space-y-2`, cada una dentro de `shadow-lg rounded-xl` usando `<AlertBanner onDismiss={...} />`. Los éxitos llevan `role="status"` y se cierran automáticamente a los `3.5 s`; los errores permanecen visibles hasta cierre manual (`X`) o nueva acción. Solo permanecen inline los errores de validación dentro de formularios/modales y los fallos de carga de pantalla completa.

## Do's and Don'ts

- **Do**: Usar `@phosphor-icons/react`, mantener copy cercano y directo en español, y cubrir estados de carga, vacío y error con contraste WCAG AA.
- **Don't**: No usar códigos administrativos en el Portal Comensal, no usar emojis, no duplicar estilos de UI fuera de `components/ui/`, y no usar animaciones perpetuas en `/kitchen` o `/counter`.
