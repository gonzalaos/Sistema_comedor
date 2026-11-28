# Backlog — Chef

Backlog de historias de usuario generado a partir de
[User_Story_Map_Chef.md](./User_Story_Map_Chef.md), organizado por Actividad,
Tarea y Story con criterios de aceptación en formato `Given / When / Then`.

Todas las historias de este backlog pertenecen al **MVP**, clasificadas
internamente por prioridad (**Alta**, **Media** o **Baja**).

## Resumen de historias

<!-- markdownlint-disable MD013 -->

| ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- |
| 1.1.1 | Ingresar con credenciales de empleado | 1. Autenticación y acceso | Alta |
| 1.2.1 | Recuperar contraseña vía email | 1. Autenticación y acceso | Media |
| 1.3.1 | Ser redirigido automáticamente a la vista de la cocina | 1. Autenticación y acceso | Alta |
| 2.1.1 | Visualizar el catálogo de ingredientes disponibles | 2. Gestión de ingredientes y recetas | Alta |
| 2.2.1 | Crear la ficha base de un nuevo plato | 2. Gestión de ingredientes y recetas | Alta |
| 2.2.2 | Asignar una lista de ingredientes | 2. Gestión de ingredientes y recetas | Alta |
| 2.2.3 | Asignar etiquetas de alérgenos y estilo dietario a la ficha del plato | 2. Gestión de ingredientes y recetas | Media |
| 2.2.4 | Enviar la ficha a revisión del administrador para su costeo y publicación | 2. Gestión de ingredientes y recetas | Alta |
| 3.1.1 | Visualizar lista de pedidos entrantes en tiempo real | 3. Recepción y organización de pedidos | Alta |
| 3.2.1 | Ver número de ticket y listado de platos con cantidades | 3. Recepción y organización de pedidos | Alta |
| 4.1.1 | Marcar un pedido como "en preparación" | 4. Preparación y despacho | Alta |
| 4.1.2 | Marcar un pedido completado como "listo" | 4. Preparación y despacho | Alta |
| 4.1.3 | Visualizar un contador de tiempo progresivo en cada pedido con estado "en preparación" | 4. Preparación y despacho | Media |
| 4.1.4 | Recibir una alerta visual cuando el contador de un pedido excede un tiempo límite | 4. Preparación y despacho | Baja |
| 4.2.1 | Al marcarse como "listo" el pedido se traslada a la cola de "listos para retirar" del encargado | 4. Preparación y despacho | Alta |
| 5.1.1 | Reducir automáticamente el stock de los ingredientes en el momento en que se confirma el pago | 5. Control de stock | Alta |

<!-- markdownlint-enable MD013 -->

---

## 1. Autenticación y acceso

### 1.1 Inicio de sesión

#### 1.1.1 Ingresar con credenciales de empleado

- **Prioridad:** Alta
- **Narrativa:** Como chef, quiero iniciar sesión con mis credenciales de
  empleado para acceder a las herramientas de cocina de mi establecimiento.
- **Criterios de aceptación:**
  - **Escenario 1 — Login válido de chef:**
    - **Given** que el chef posee una cuenta activa con rol chef
    - **When** ingresa su email y contraseña correctos en la pantalla de acceso
    - **Then** el sistema valida las credenciales y abre su sesión de trabajo
  - **Escenario 2 — Credenciales inválidas o cuenta suspendida:**
    - **Given** que la cuenta fue dada de baja o las credenciales son
      incorrectas
    - **When** el usuario intenta iniciar sesión
    - **Then** el sistema bloquea el acceso y muestra el error correspondiente

### 1.2 Recuperar contraseña

#### 1.2.1 Recuperar contraseña vía email

- **Prioridad:** Media
- **Narrativa:** Como chef, quiero recuperar mi contraseña por email para no
  quedar bloqueado fuera de la cocina si olvido mis credenciales.
- **Criterios de aceptación:**
  - **Escenario 1 — Envío de enlace de recuperación:**
    - **Given** que el chef está en el flujo de recuperación de contraseña
    - **When** ingresa su email de empleado registrado
    - **Then** el sistema envía un enlace temporal de restablecimiento a su
      correo
  - **Escenario 2 — Cambio de contraseña exitoso:**
    - **Given** que el chef accede mediante un enlace de recuperación vigente
    - **When** guarda una nueva contraseña válida
    - **Then** el sistema actualiza sus credenciales e invalida el token usado

### 1.3 Ruteo de vistas

#### 1.3.1 Ser redirigido automáticamente a la vista de la cocina

- **Prioridad:** Alta
- **Narrativa:** Como chef autenticado, quiero ser redirigido automáticamente a
  la vista de cocina para operar sin pasos adicionales ni acceder a vistas de
  otros roles.
- **Criterios de aceptación:**
  - **Escenario 1 — Redirección inicial tras login:**
    - **Given** que el usuario se autenticó con rol chef
    - **When** finaliza el inicio de sesión
    - **Then** el sistema lo redirige directamente al panel de cocina
  - **Escenario 2 — Restricción de rutas de otros roles:**
    - **Given** que el chef tiene sesión activa
    - **When** intenta navegar manualmente a una ruta exclusiva de
      administrador o encargado
    - **Then** el sistema impide el acceso y lo mantiene o redirige a la vista
      de cocina

---

## 2. Gestión de ingredientes y recetas

### 2.1 Ingredientes

#### 2.1.1 Visualizar el catálogo de ingredientes disponibles

- **Prioridad:** Alta
- **Narrativa:** Como chef, quiero visualizar el catálogo de ingredientes
  disponibles del inventario para saber con qué materia prima cuento al armar
  recetas.
- **Criterios de aceptación:**
  - **Escenario 1 — Listado de ingredientes activos:**
    - **Given** que el administrador cargó ingredientes activos en el
      inventario del establecimiento
    - **When** el chef consulta el catálogo de ingredientes
    - **Then** el sistema muestra únicamente los ingredientes activos con su
      unidad y disponibilidad actual
  - **Escenario 2 — Ingredientes discontinuados excluidos:**
    - **Given** que existen ingredientes marcados como discontinuados en el
      inventario base
    - **When** el chef abre el selector o catálogo de ingredientes
    - **Then** los ingredientes discontinuados no se ofrecen para nuevas recetas

### 2.2 Platos y recetas

#### 2.2.1 Crear la ficha base de un nuevo plato

- **Prioridad:** Alta
- **Narrativa:** Como chef, quiero crear la ficha base de un nuevo plato con
  nombre, descripción y foto para incorporarlo al menú en preparación.
- **Criterios de aceptación:**
  - **Escenario 1 — Creación de ficha en borrador:**
    - **Given** que el chef está en la sección de platos y recetas
    - **When** completa los campos obligatorios de nombre, descripción e imagen
      y guarda
    - **Then** el sistema crea la ficha del plato en estado borrador
  - **Escenario 2 — Campos obligatorios incompletos:**
    - **Given** que el chef crea la ficha de un plato
    - **When** intenta guardar sin nombre o descripción
    - **Then** el sistema impide guardar y señala los campos requeridos

#### 2.2.2 Asignar una lista de ingredientes

- **Prioridad:** Alta
- **Narrativa:** Como chef, quiero asignar la lista de ingredientes y sus
  cantidades exactas a la ficha de un plato para definir su receta y permitir el
  control automático de stock.
- **Criterios de aceptación:**
  - **Escenario 1 — Asignación de ingredientes con cantidades:**
    - **Given** que existe una ficha de plato en edición e ingredientes
      activos en inventario
    - **When** el chef selecciona ingredientes, define la cantidad requerida por
      porción y guarda
    - **Then** el sistema vincula la receta al plato para costeo y descuento de
      stock
  - **Escenario 2 — Cantidad inválida o receta vacía:**
    - **Given** que el chef edita los ingredientes de un plato
    - **When** ingresa una cantidad menor o igual a cero o deja un ingrediente
      duplicado sin consolidar
    - **Then** el sistema muestra un error de validación y evita guardar valores
      inconsistentes

#### 2.2.3 Asignar etiquetas de alérgenos y estilo dietario a la ficha del plato

- **Prioridad:** Media
- **Narrativa:** Como chef, quiero asignar etiquetas de alérgenos y estilo
  dietario a cada plato para que el comensal pueda filtrarlos e informarse con
  precisión.
- **Criterios de aceptación:**
  - **Escenario 1 — Selección de alérgenos y estilo dietario:**
    - **Given** que el chef está editando la ficha de un plato
    - **When** marca los alérgenos presentes y las etiquetas de dieta
      aplicables y guarda
    - **Then** el sistema asocia las etiquetas al plato para la revisión y el
      catálogo
  - **Escenario 2 — Actualización de etiquetas tras devolución:**
    - **Given** que el administrador devolvió un plato con observaciones sobre
      sus alérgenos
    - **When** el chef corrige las etiquetas y guarda
    - **Then** la ficha refleja las etiquetas actualizadas antes de reenviarla

<!-- markdownlint-disable-next-line MD013 -->
#### 2.2.4 Enviar la ficha a revisión del administrador para su costeo y publicación

- **Prioridad:** Alta
- **Narrativa:** Como chef, quiero enviar la ficha completa de un plato a
  revisión del administrador para que fije su precio y apruebe su publicación.
- **Criterios de aceptación:**
  - **Escenario 1 — Envío válido a revisión:**
    - **Given** que la ficha del plato tiene datos base completos y al menos un
      ingrediente asignado
    - **When** el chef presiona "Enviar a revisión"
    - **Then** el estado de la ficha cambia a "pendiente de revisión" y aparece
      en la bandeja del administrador
  - **Escenario 2 — Intento de envío con ficha incompleta:**
    - **Given** que la ficha no tiene ingredientes cargados o le faltan campos
      obligatorios
    - **When** el chef intenta enviarla a revisión
    - **Then** el sistema bloquea el envío e indica qué información falta
      completar

---

## 3. Recepción y organización de pedidos

### 3.1 Cola de pedidos

#### 3.1.1 Visualizar lista de pedidos entrantes en tiempo real

- **Prioridad:** Alta
- **Narrativa:** Como chef, quiero visualizar en tiempo real la cola de pedidos
  entrantes pagados para organizar la producción en la cocina al instante.
- **Criterios de aceptación:**
  - **Escenario 1 — Aparición automática de nuevo pedido pagado:**
    - **Given** que el chef tiene abierta la cola de pedidos de cocina
    - **When** un comensal completa un pago aprobado en el establecimiento
    - **Then** el nuevo pedido aparece automáticamente en la cola entrante en
      orden de llegada sin recargar la pantalla
  - **Escenario 2 — Cola sin pedidos activos:**
    - **Given** que no hay pedidos pagados pendientes ni en preparación
    - **When** el chef consulta la cola de cocina
    - **Then** el sistema muestra un estado vacío indicando que no hay pedidos
      entrantes

### 3.2 Detalle del pedido

#### 3.2.1 Ver número de ticket y listado de platos con cantidades

- **Prioridad:** Alta
- **Narrativa:** Como chef, quiero ver el número de ticket y el listado de
  platos con sus cantidades en cada pedido para prepararlo sin errores.
- **Criterios de aceptación:**
  - **Escenario 1 — Visualización clara del detalle en cocina:**
    - **Given** que existe un pedido en la cola de cocina
    - **When** el chef visualiza la tarjeta o detalle del pedido
    - **Then** el sistema muestra el número de ticket y cada plato solicitado
      con su respectiva cantidad
  - **Escenario 2 — Pedido con múltiples platos:**
    - **Given** que un pedido incluye varios platos distintos con diferentes
      cantidades
    - **When** el chef revisa la comanda
    - **Then** todos los ítems se listan completos con su cantidad exacta sin
      truncar información

---

## 4. Preparación y despacho

### 4.1 Gestión de estados

#### 4.1.1 Marcar un pedido como "en preparación"

- **Prioridad:** Alta
- **Narrativa:** Como chef, quiero marcar un pedido entrante como "en
  preparación" para indicar que la cocina comenzó a elaborarlo y reflejarlo al
  comensal.
- **Criterios de aceptación:**
  - **Escenario 1 — Cambio de estado a "en preparación":**
    - **Given** que un pedido se encuentra en estado pendiente o entrante
    - **When** el chef selecciona la acción para iniciar la preparación
    - **Then** el pedido pasa a estado "en preparación", inicia su contador de
      tiempo y actualiza el seguimiento del comensal
  - **Escenario 2 — Acción no válida sobre estado incompatible:**
    - **Given** que el pedido ya figura como "listo" o "entregado"
    - **When** se consulta el pedido
    - **Then** el sistema no permite volver a marcarlo como recién iniciado

#### 4.1.2 Marcar un pedido completado como "listo"

- **Prioridad:** Alta
- **Narrativa:** Como chef, quiero marcar un pedido terminado como "listo" para
  dar por finalizada su cocción y habilitar su entrega en mostrador.
- **Criterios de aceptación:**
  - **Escenario 1 — Finalización de preparación:**
    - **Given** que un pedido está en estado "en preparación"
    - **When** el chef lo marca como "listo"
    - **Then** el estado del pedido cambia a "listo", se detiene el contador de
      cocina y se notifica el cambio al comensal

<!-- markdownlint-disable-next-line MD013 -->
#### 4.1.3 Visualizar un contador de tiempo progresivo en cada pedido con estado "en preparación"

- **Prioridad:** Media
- **Narrativa:** Como chef, quiero ver un contador progresivo en cada pedido en
  preparación para controlar cuánto tiempo lleva elaborándose.
- **Criterios de aceptación:**
  - **Escenario 1 — Avance continuo del cronómetro:**
    - **Given** que un pedido pasó a estado "en preparación"
    - **When** transcurren los segundos y minutos mientras sigue en cocina
    - **Then** la tarjeta del pedido muestra un contador progresivo que avanza
      de forma continua desde el inicio de la preparación
  - **Escenario 2 — Persistencia ante recarga de pantalla:**
    - **Given** que un pedido lleva 5 minutos en preparación
    - **When** el chef recarga la vista de cocina
    - **Then** el contador continúa mostrando el tiempo real transcurrido desde
      la hora de inicio registrada

<!-- markdownlint-disable-next-line MD013 -->
#### 4.1.4 Recibir una alerta visual cuando el contador de un pedido excede un tiempo límite

- **Prioridad:** Baja
- **Narrativa:** Como chef, quiero ver una alerta visual cuando un pedido supera
  el tiempo límite de preparación para priorizarlo y evitar mayores demoras.
- **Criterios de aceptación:**
  - **Escenario 1 — Activación de alerta por demora:**
    - **Given** que un pedido en preparación tiene un tiempo límite configurado
    - **When** su contador progresivo supera dicho tiempo límite
    - **Then** el sistema resalta la tarjeta del pedido con una alerta visual de
      demora y dispara la actualización de espera hacia el comensal
  - **Escenario 2 — Cese de alerta al completar el pedido:**
    - **Given** que un pedido mostraba alerta visual por demora
    - **When** el chef lo marca como "listo"
    - **Then** el pedido sale de la cola activa de preparación junto con su
      alerta

### 4.2 Sincronización automática

<!-- markdownlint-disable-next-line MD013 -->
#### 4.2.1 Al marcarse como "listo" el pedido se traslada a la cola de "listos para retirar" del encargado

- **Prioridad:** Alta
- **Narrativa:** Como chef, quiero que al marcar un pedido como "listo" pase
  automáticamente a la cola del encargado de mostrador para agilizar el retiro
  sin coordinación manual.
- **Criterios de aceptación:**
  - **Escenario 1 — Transferencia inmediata a mostrador:**
    - **Given** que el chef y el encargado tienen sus vistas activas en el
      mismo establecimiento
    - **When** el chef marca un pedido como "listo"
    - **Then** el pedido desaparece de la cola activa de cocina y aparece en
      tiempo real en la cola de "listos para retirar" del encargado

---

## 5. Control de stock

### 5.1 Reducción automática

<!-- markdownlint-disable-next-line MD013 -->
#### 5.1.1 Reducir automáticamente el stock de los ingredientes en el momento en que se confirma el pago

- **Prioridad:** Alta
- **Narrativa:** Como chef, quiero que el stock de ingredientes se descuente
  automáticamente al confirmarse el pago de un pedido para mantener el
  inventario sincronizado con las ventas reales.
- **Criterios de aceptación:**
  - **Escenario 1 — Descuento exacto según receta y cantidades:**
    - **Given** que un pedido pagado contiene platos con recetas e ingredientes
      definidos
    - **When** se confirma el pago aprobado del pedido
    - **Then** el sistema descuenta automáticamente del stock la cantidad de
      cada ingrediente multiplicada por las unidades pedidas
  - **Escenario 2 — Disparo de agotamiento automático y alerta crítica:**
    - **Given** que el descuento de stock deja un ingrediente por debajo del
      umbral crítico o sin cantidad para cubrir una porción
    - **When** finaliza la actualización del inventario
    - **Then** los platos afectados pasan automáticamente a "agotado" en el
      catálogo y se genera la alerta para el administrador
  - **Escenario 3 — Pago rechazado no modifica inventario:**
    - **Given** que un comensal intenta pagar un pedido pero la pasarela lo
      rechaza
    - **When** se procesa la respuesta fallida
    - **Then** el stock de ingredientes permanece sin cambios
