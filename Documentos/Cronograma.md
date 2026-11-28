# Cronograma de Sprints — MVP

Planificación en **6 sprints de 1 semana** (Semanas 1 a 6) con las **71
historias de usuario** de los cuatro backlogs del MVP:

- [Backlog_Comensal.md](./Backlog_Comensal.md) (25 historias)
- [Backlog_Chef.md](./Backlog_Chef.md) (16 historias)
- [Backlog_Encargado.md](./Backlog_Encargado.md) (8 historias)
- [Backlog_Administrador.md](./Backlog_Administrador.md) (22 historias)

Criterio de distribución por flujo funcional y dependencias (`Alta` →
`Media` → `Baja`): los Sprints 1 a 4 construyen el circuito operativo
central de punta a punta, el Sprint 5 incorpora soporte, filtros, alertas
y reportes clave, y el Sprint 6 completa la personalización, promociones,
calificaciones y métricas complementarias.

## Resumen general

<!-- markdownlint-disable MD013 -->

| Sprint | Duración | Foco principal | Historias | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Sprint 1 | Semana 1 | Acceso, roles y configuración inicial | 11 | Alta |
| Sprint 2 | Semana 2 | Inventario base, recetas y aprobación de menú | 10 | Alta |
| Sprint 3 | Semana 3 | Catálogo del comensal, detalle de plato y carrito | 8 | Alta |
| Sprint 4 | Semana 4 | Pago online, cocina en tiempo real y entrega en mostrador | 13 | Alta |
| Sprint 5 | Semana 5 | Soporte de cuentas, filtros, alertas y control operativo | 17 | Media |
| Sprint 6 | Semana 6 | Personalización, promociones, calificaciones y analítica | 12 | Baja |

<!-- markdownlint-enable MD013 -->

---

## Sprint 1 (Semana 1) — Acceso, roles y configuración inicial

- **Objetivo:** Habilitar el acceso autenticado por rol, el alta y asignación de
  personal y la configuración operativa base del establecimiento.
- **Dependencias clave:** Sin dependencias previas (base de acceso y
  configuración del sistema).
- **Entregable:** Usuarios y empleados autenticados con ruteo por rol, cuentas
  operativas creadas y horarios del establecimiento definidos.

### Acceso y selección de establecimiento del comensal

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Comensal | 1.1.1 | Crear cuenta con email y contraseña | 1. Autenticación y gestión de usuario | Alta |
| Comensal | 1.2.1 | Iniciar sesión con email y contraseña | 1. Autenticación y gestión de usuario | Alta |
| Comensal | 1.5.1 | Seleccionar establecimiento manualmente buscando por nombre | 1. Autenticación y gestión de usuario | Alta |

<!-- markdownlint-enable MD013 -->

### Acceso y ruteo de vistas del personal

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Chef | 1.1.1 | Ingresar con credenciales de empleado | 1. Autenticación y acceso | Alta |
| Chef | 1.3.1 | Ser redirigido automáticamente a la vista de la cocina | 1. Autenticación y acceso | Alta |
| Encargado | 1.1.1 | Ingresar con credenciales de encargado de mostrador | 1. Autenticación y acceso | Alta |
| Encargado | 1.3.1 | Ser redirigido a la vista de encargado de mostrador | 1. Autenticación y acceso | Alta |
| Administrador | 1.1.1 | Ingresar con credenciales de administrador | 1. Autenticación y acceso | Alta |

<!-- markdownlint-enable MD013 -->

### Gestión de personal y configuración operativa

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Administrador | 2.1.1 | Configurar días y horarios de apertura y cierre | 2. Configuración del establecimiento | Alta |
| Administrador | 3.1.1 | Dar de alta nuevas cuentas para empleados | 3. Gestión de personal | Alta |
| Administrador | 3.1.2 | Asignar y modificar roles para restringir el acceso a vistas | 3. Gestión de personal | Alta |

<!-- markdownlint-enable MD013 -->

---

## Sprint 2 (Semana 2) — Inventario base, recetas y aprobación de menú

- **Objetivo:** Permitir la gestión de ingredientes y stock inicial, la creación
  de fichas y recetas por el chef y su revisión, costeo y publicación por el
  administrador.
- **Dependencias clave:** Sprint 1 (sesiones activas y ruteo para Administrador
  y Chef).
- **Entregable:** Flujo completo de inventario → receta → revisión y costeo →
  plato publicado en el catálogo.

### Inventario de ingredientes y stock inicial

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Administrador | 4.1.1 | Crear, editar y discontinuar ingredientes del inventario base | 4. Gestión de inventario | Alta |
| Administrador | 4.1.2 | Ingresar y actualizar manualmente el stock inicial de los ingredientes | 4. Gestión de inventario | Alta |
| Chef | 2.1.1 | Visualizar el catálogo de ingredientes disponibles | 2. Gestión de ingredientes y recetas | Alta |

<!-- markdownlint-enable MD013 -->

### Creación de fichas y recetas en cocina

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Chef | 2.2.1 | Crear la ficha base de un nuevo plato | 2. Gestión de ingredientes y recetas | Alta |
| Chef | 2.2.2 | Asignar una lista de ingredientes | 2. Gestión de ingredientes y recetas | Alta |
| Chef | 2.2.4 | Enviar la ficha a revisión del administrador para su costeo y publicación | 2. Gestión de ingredientes y recetas | Alta |

<!-- markdownlint-enable MD013 -->

### Revisión, costeo y publicación del menú

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Administrador | 5.1.1 | Visualizar la lista de platos que están pendientes de revisión | 5. Aprobación y costeo de menú | Alta |
| Administrador | 5.1.2 | Revisar los ingredientes, alérgenos y costo de materia prima base de cada plato | 5. Aprobación y costeo de menú | Alta |
| Administrador | 5.2.1 | Fijar el precio final de venta al público | 5. Aprobación y costeo de menú | Alta |
| Administrador | 5.2.2 | Aprobar el plato para su publicación en el catálogo visible de los comensales | 5. Aprobación y costeo de menú | Alta |

<!-- markdownlint-enable MD013 -->

---

## Sprint 3 (Semana 3) — Catálogo del comensal, detalle de plato y carrito

- **Objetivo:** Habilitar al comensal la exploración del catálogo del
  establecimiento, detección automática de agotados, búsqueda, detalle y armado
  del pedido en el carrito.
- **Dependencias clave:** Sprint 1 (selección de establecimiento) y Sprint 2
  (platos publicados e inventario cargado).
- **Entregable:** Catálogo navegable con disponibilidad en tiempo real, detalle
  del plato y carrito listo para avanzar al pago.

### Exploración y búsqueda en el catálogo

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Comensal | 2.1.1 | Ver catálogo del establecimiento seleccionado | 2. Buscar plato en el catálogo | Alta |
| Comensal | 2.1.2 | Mostrar como agotados los platos sin stock automáticamente | 2. Buscar plato en el catálogo | Alta |
| Comensal | 2.2.3 | Buscar plato por nombre | 2. Buscar plato en el catálogo | Alta |

<!-- markdownlint-enable MD013 -->

### Ficha y detalle del plato

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Comensal | 3.1.1 | Visualizar nombre, foto y descripción detallada del plato | 3. Ver detalle del plato | Alta |
| Comensal | 3.1.3 | Ver precio del plato | 3. Ver detalle del plato | Alta |

<!-- markdownlint-enable MD013 -->

### Armado y gestión del carrito

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Comensal | 4.1.1 | Agregar plato al carrito | 4. Agregar plato y configurar pedido | Alta |
| Comensal | 4.1.2 | Ver cantidad de platos agregados y precio total acumulado | 4. Agregar plato y configurar pedido | Alta |
| Comensal | 4.1.3 | Agregar y quitar cantidades de los platos ya agregados | 4. Agregar plato y configurar pedido | Alta |

<!-- markdownlint-enable MD013 -->

---

<!-- markdownlint-disable-next-line MD013 -->
## Sprint 4 (Semana 4) — Pago online, cocina en tiempo real y entrega en mostrador

- **Objetivo:** Cerrar el circuito transaccional principal punta a punta: pago
  con Mercado Pago, descuento automático de stock, preparación en cocina,
  despacho a mostrador y validación de retiro.
- **Dependencias clave:** Sprints 1, 2 y 3 (establecimiento, menú con stock,
  carrito y vistas de Cocina y Mostrador).
- **Entregable:** Circuito operativo completo desde el pago del pedido hasta su
  entrega validada por código en mostrador.

### Pago online y confirmación del pedido

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Comensal | 5.1.1 | Pagar el pedido con Mercado Pago | 5. Pagar pedido | Alta |
| Comensal | 5.2.1 | Ver confirmación de pago exitosa y recibir comprobante por email | 5. Pagar pedido | Alta |
| Chef | 5.1.1 | Reducir automáticamente el stock de los ingredientes en el momento en que se confirma el pago | 5. Control de stock | Alta |

<!-- markdownlint-enable MD013 -->

### Cola de cocina y preparación de pedidos

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Chef | 3.1.1 | Visualizar lista de pedidos entrantes en tiempo real | 3. Recepción y organización de pedidos | Alta |
| Chef | 3.2.1 | Ver número de ticket y listado de platos con cantidades | 3. Recepción y organización de pedidos | Alta |
| Chef | 4.1.1 | Marcar un pedido como "en preparación" | 4. Preparación y despacho | Alta |
| Chef | 4.1.2 | Marcar un pedido completado como "listo" | 4. Preparación y despacho | Alta |
| Chef | 4.2.1 | Al marcarse como "listo" el pedido se traslada a la cola de "listos para retirar" del encargado | 4. Preparación y despacho | Alta |

<!-- markdownlint-enable MD013 -->

### Despacho, validación de código y entrega en mostrador

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Comensal | 6.1.1 | Visualizar el código para validar el retiro en mostrador | 6. Retirar pedido | Alta |
| Encargado | 2.1.1 | Visualizar en tiempo real la lista de pedidos que la cocina marcó como "listos" | 2. Gestión de despacho y monitoreo | Alta |
| Encargado | 3.1.1 | Verificar oralmente el código numérico del pedido para confirmar la entrega | 3. Validación de retiro | Alta |
| Encargado | 3.2.1 | Confirmar la entrega tras validar el código con el comensal y visualizar la confirmación | 3. Validación de retiro | Alta |
| Encargado | 3.2.2 | Marcar el pedido como "entregado" para sacarlo de la cola activa | 3. Validación de retiro | Alta |

<!-- markdownlint-enable MD013 -->

---

<!-- markdownlint-disable-next-line MD013 -->
## Sprint 5 (Semana 5) — Soporte de cuentas, filtros, alertas y control operativo

- **Objetivo:** Sumar capacidades operativas y de seguridad clave: recuperación
  de contraseñas, baja de personal, métodos de pago, filtros manuales y
  alérgenos, devolución de fichas, umbrales críticos de stock, seguimiento de
  tiempos y reporte de ventas.
- **Dependencias clave:** Sprints 1 a 4 (flujos centrales operativos y circuito
  de pedidos funcionando).
- **Entregable:** Plataforma reforzada con recuperación de acceso, alérgenos,
  alertas tempranas de stock, rechazo de platos y reporte de facturación.

### Recuperación de contraseñas y gestión de cuentas

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Comensal | 1.3.1 | Recuperar contraseña vía email | 1. Autenticación y gestión de usuario | Media |
| Comensal | 1.4.1 | Editar nombre, apellido y email | 1. Autenticación y gestión de usuario | Media |
| Chef | 1.2.1 | Recuperar contraseña vía email | 1. Autenticación y acceso | Media |
| Encargado | 1.2.1 | Recuperar contraseña vía email | 1. Autenticación y acceso | Media |
| Administrador | 1.2.1 | Recuperar contraseña vía email | 1. Autenticación y acceso | Media |
| Administrador | 3.1.3 | Suspender o dar de baja cuentas de exempleados | 3. Gestión de personal | Media |

<!-- markdownlint-enable MD013 -->

### Alérgenos, filtros manuales y corrección de fichas

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Chef | 2.2.3 | Asignar etiquetas de alérgenos y estilo dietario a la ficha del plato | 2. Gestión de ingredientes y recetas | Media |
| Administrador | 5.2.3 | Rechazar el plato y devolverlo adjuntando comentarios de corrección | 5. Aprobación y costeo de menú | Media |
| Comensal | 2.2.2 | Ingresar filtros manuales | 2. Buscar plato en el catálogo | Media |
| Comensal | 3.1.2 | Ver lista de ingredientes y etiquetas de alérgenos | 3. Ver detalle del plato | Media |

<!-- markdownlint-enable MD013 -->

### Monitoreo de tiempos y detalle rápido de despacho

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Chef | 4.1.3 | Visualizar un contador de tiempo progresivo en cada pedido con estado "en preparación" | 4. Preparación y despacho | Media |
| Comensal | 5.2.2 | Ver estado actual del pedido y tiempo estimado de espera | 5. Pagar pedido | Media |
| Encargado | 2.1.2 | Ver detalles rápidos del pedido | 2. Gestión de despacho y monitoreo | Media |

<!-- markdownlint-enable MD013 -->

### Control de stock crítico, pagos y reporte de ventas

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Administrador | 2.1.2 | Habilitar o deshabilitar métodos de pago online disponibles | 2. Configuración del establecimiento | Media |
| Administrador | 4.1.3 | Definir el umbral de stock mínimo o crítico para cada ingrediente | 4. Gestión de inventario | Media |
| Administrador | 4.1.4 | Visualizar alertas de reabastecimiento cuando los ingredientes alcanzan su nivel crítico | 4. Gestión de inventario | Media |
| Administrador | 6.1.1 | Visualizar el total de ingresos y volumen de pedidos filtrado por día, semana o mes | 6. Reportes y métricas | Media |

<!-- markdownlint-enable MD013 -->

---

<!-- markdownlint-disable-next-line MD013 -->
## Sprint 6 (Semana 6) — Personalización, promociones, calificaciones y analítica

- **Objetivo:** Completar el MVP con personalización de perfil y marca, filtros
  automáticos por dieta, alertas reactivas ante demoras, promociones
  comerciales, sistema de calificaciones y métricas de rendimiento.
- **Dependencias clave:** Sprints 3, 4 y 5 (pedidos entregados,
  filtros/alérgenos y contador de tiempos en cocina).
- **Entregable:** MVP completo listo para producción con identidad visual,
  promociones, monitoreo de demoras, calificaciones y rankings.

### Perfil del comensal y filtros automáticos por dieta

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Comensal | 1.4.2 | Configurar restricciones alimentarias y preferencias de dietas | 1. Autenticación y gestión de usuario | Baja |
| Comensal | 1.4.3 | Editar foto, edad, género y domicilio | 1. Autenticación y gestión de usuario | Baja |
| Comensal | 2.2.1 | Aplicar automáticamente los filtros guardados en el perfil del usuario | 2. Buscar plato en el catálogo | Baja |

<!-- markdownlint-enable MD013 -->

### Alertas reactivas ante demoras en cocina

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Chef | 4.1.4 | Recibir una alerta visual cuando el contador de un pedido excede un tiempo límite | 4. Preparación y despacho | Baja |
| Comensal | 5.2.3 | Ver actualización reactiva del tiempo ante demoras | 5. Pagar pedido | Baja |

<!-- markdownlint-enable MD013 -->

### Identidad visual y promociones del establecimiento

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Administrador | 2.2.1 | Editar el nombre, logo, descripción de la empresa y colores primarios | 2. Configuración del establecimiento | Baja |
| Administrador | 5.3.1 | Configurar el porcentaje de descuento para promociones | 5. Aprobación y costeo de menú | Baja |
| Administrador | 5.3.2 | Configurar la duración de la promoción | 5. Aprobación y costeo de menú | Baja |

<!-- markdownlint-enable MD013 -->

### Calificaciones de comensales y métricas de rendimiento

<!-- markdownlint-disable MD013 -->

| Rol | ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| Comensal | 7.1.1 | Dejar una puntuación de 1 a 5 estrellas al pedido retirado | 7. Sistema de calificación | Baja |
| Comensal | 7.1.2 | Dejar un comentario escrito sobre la calidad de la comida o el servicio | 7. Sistema de calificación | Baja |
| Administrador | 6.2.1 | Ver el ranking actualizado de los platos más vendidos | 6. Reportes y métricas | Baja |
| Administrador | 6.2.2 | Ver el promedio de puntuación (estrellas) de cada plato y leer los comentarios dejados por los comensales | 6. Reportes y métricas | Baja |

<!-- markdownlint-enable MD013 -->
