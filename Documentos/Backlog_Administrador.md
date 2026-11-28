# Backlog — Administrador

Backlog de historias de usuario generado a partir de
[User_Story_Map_Administrador.md](./User_Story_Map_Administrador.md),
organizado por Actividad, Tarea y Story con criterios de aceptación en formato
`Given / When / Then`.

Todas las historias de este backlog pertenecen al **MVP**, clasificadas
internamente por prioridad (**Alta**, **Media** o **Baja**).

## Resumen de historias

<!-- markdownlint-disable MD013 -->

| ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- |
| 1.1.1 | Ingresar con credenciales de administrador | 1. Autenticación y acceso | Alta |
| 1.2.1 | Recuperar contraseña vía email | 1. Autenticación y acceso | Media |
| 2.1.1 | Configurar días y horarios de apertura y cierre | 2. Configuración del establecimiento | Alta |
| 2.1.2 | Habilitar o deshabilitar métodos de pago online disponibles | 2. Configuración del establecimiento | Media |
| 2.2.1 | Editar el nombre, logo, descripción de la empresa y colores primarios | 2. Configuración del establecimiento | Baja |
| 3.1.1 | Dar de alta nuevas cuentas para empleados | 3. Gestión de personal | Alta |
| 3.1.2 | Asignar y modificar roles para restringir el acceso a vistas | 3. Gestión de personal | Alta |
| 3.1.3 | Suspender o dar de baja cuentas de exempleados | 3. Gestión de personal | Media |
| 4.1.1 | Crear, editar y discontinuar ingredientes del inventario base | 4. Gestión de inventario | Alta |
| 4.1.2 | Ingresar y actualizar manualmente el stock inicial de los ingredientes | 4. Gestión de inventario | Alta |
| 4.1.3 | Definir el umbral de stock mínimo o crítico para cada ingrediente | 4. Gestión de inventario | Media |
| 4.1.4 | Visualizar alertas de reabastecimiento cuando los ingredientes alcanzan su nivel crítico | 4. Gestión de inventario | Media |
| 5.1.1 | Visualizar la lista de platos que están pendientes de revisión | 5. Aprobación y costeo de menú | Alta |
| 5.1.2 | Revisar los ingredientes, alérgenos y costo de materia prima base de cada plato | 5. Aprobación y costeo de menú | Alta |
| 5.2.1 | Fijar el precio final de venta al público | 5. Aprobación y costeo de menú | Alta |
| 5.2.2 | Aprobar el plato para su publicación en el catálogo visible de los comensales | 5. Aprobación y costeo de menú | Alta |
| 5.2.3 | Rechazar el plato y devolverlo adjuntando comentarios de corrección | 5. Aprobación y costeo de menú | Media |
| 5.3.1 | Configurar el porcentaje de descuento para promociones | 5. Aprobación y costeo de menú | Baja |
| 5.3.2 | Configurar la duración de la promoción | 5. Aprobación y costeo de menú | Baja |
| 6.1.1 | Visualizar el total de ingresos y volumen de pedidos filtrado por día, semana o mes | 6. Reportes y métricas | Media |
| 6.2.1 | Ver el ranking actualizado de los platos más vendidos | 6. Reportes y métricas | Baja |
| 6.2.2 | Ver el promedio de puntuación (estrellas) de cada plato y leer los comentarios dejados por los comensales | 6. Reportes y métricas | Baja |

<!-- markdownlint-enable MD013 -->

---

## 1. Autenticación y acceso

### 1.1 Inicio de sesión

#### 1.1.1 Ingresar con credenciales de administrador

- **Prioridad:** Alta
- **Narrativa:** Como administrador, quiero iniciar sesión con mis credenciales
  para administrar la configuración, el personal, el menú y los reportes del
  establecimiento.
- **Criterios de aceptación:**
  - **Escenario 1 — Login válido de administrador:**
    - **Given** que el administrador posee una cuenta activa con rol
      administrador
    - **When** ingresa su email y contraseña correctos
    - **Then** el sistema autentica la sesión y lo dirige al panel de
      administración
  - **Escenario 2 — Credenciales inválidas o rol insuficiente:**
    - **Given** que las credenciales son erróneas o pertenecen a un usuario sin
      rol administrador
    - **When** intenta acceder al panel administrativo
    - **Then** el sistema deniega el acceso y muestra el error correspondiente

### 1.2 Recuperar contraseña

#### 1.2.1 Recuperar contraseña vía email

- **Prioridad:** Media
- **Narrativa:** Como administrador, quiero recuperar mi contraseña mediante mi
  email para restablecer el acceso al panel de gestión en caso de olvido.
- **Criterios de aceptación:**
  - **Escenario 1 — Solicitud de restablecimiento:**
    - **Given** que el administrador está en la pantalla de recuperación de
      clave
    - **When** ingresa su email registrado y confirma la solicitud
    - **Then** el sistema envía un enlace de recuperación con expiración a su
      correo
  - **Escenario 2 — Definición de nueva contraseña:**
    - **Given** que el administrador abrió un enlace de recuperación válido
    - **When** ingresa una nueva contraseña válida y guarda
    - **Then** el sistema actualiza la clave e invalida el enlace utilizado

---

## 2. Configuración del establecimiento

### 2.1 Operaciones

#### 2.1.1 Configurar días y horarios de apertura y cierre

- **Prioridad:** Alta
- **Narrativa:** Como administrador, quiero configurar los días y horarios de
  apertura y cierre de mi establecimiento para controlar cuándo pueden realizar
  pedidos los comensales.
- **Criterios de aceptación:**
  - **Escenario 1 — Guardado de grilla horaria válida:**
    - **Given** que el administrador está en la configuración operativa del
      establecimiento
    - **When** define los días laborales y horarios de apertura y cierre válidos
      y guarda
    - **Then** el sistema persiste la configuración y la aplica para validar
      futuros pedidos
  - **Escenario 2 — Horario incoherente:**
    - **Given** que el administrador edita los horarios de atención
    - **When** intenta guardar un horario de cierre anterior o igual al de
      apertura
    - **Then** el sistema rechaza el cambio y solicita corregir el rango horario

#### 2.1.2 Habilitar o deshabilitar métodos de pago online disponibles

- **Prioridad:** Media
- **Narrativa:** Como administrador, quiero habilitar o deshabilitar los
  métodos de pago online del establecimiento para gestionar qué medios acepta
  el comedor.
- **Criterios de aceptación:**
  - **Escenario 1 — Activación o desactivación de método de pago:**
    - **Given** que el administrador accede a la configuración de pagos
    - **When** habilita o deshabilita un método de pago online (como Mercado
      Pago) y guarda
    - **Then** el cambio se refleja de inmediato en el checkout disponible para
      los comensales
  - **Escenario 2 — Deshabilitar todos los métodos de pago:**
    - **Given** que el administrador está editando los métodos de pago activos
    - **When** deshabilita el único método de pago disponible
    - **Then** el sistema advierte que los comensales no podrán finalizar
      compras online hasta habilitar al menos uno

### 2.2 Identidad visual

#### 2.2.1 Editar el nombre, logo, descripción de la empresa y colores primarios

- **Prioridad:** Baja
- **Narrativa:** Como administrador, quiero personalizar el nombre, logo,
  descripción y colores primarios del establecimiento para reflejar la
  identidad visual de mi marca ante los comensales.
- **Criterios de aceptación:**
  - **Escenario 1 — Actualización de identidad visual:**
    - **Given** que el administrador está en la sección de identidad visual
    - **When** modifica el nombre, sube un logo válido, edita la descripción y
      selecciona colores primarios válidos
    - **Then** el sistema guarda los cambios y los aplica en la vista pública
      del establecimiento
  - **Escenario 2 — Formato de logo o color inválido:**
    - **Given** que el administrador edita la identidad visual
    - **When** carga un archivo con formato no soportado o un código de color
      inválido
    - **Then** el sistema rechaza la actualización e informa el error de formato

---

## 3. Gestión de personal

### 3.1 Empleados

#### 3.1.1 Dar de alta nuevas cuentas para empleados

- **Prioridad:** Alta
- **Narrativa:** Como administrador, quiero dar de alta nuevas cuentas de
  empleados para que el personal de cocina y mostrador pueda operar en el
  sistema.
- **Criterios de aceptación:**
  - **Escenario 1 — Alta exitosa de empleado:**
    - **Given** que el administrador accede al módulo de gestión de personal
    - **When** ingresa nombre, apellido, email no registrado y rol inicial del
      empleado y confirma
    - **Then** el sistema crea la cuenta activa asociada al establecimiento y
      notifica las credenciales o enlace de acceso
  - **Escenario 2 — Email ya registrado:**
    - **Given** que existe otra cuenta en el sistema con el email ingresado
    - **When** el administrador intenta dar de alta al empleado con ese email
    - **Then** el sistema impide la creación y muestra un mensaje de email
      duplicado

#### 3.1.2 Asignar y modificar roles para restringir el acceso a vistas

- **Prioridad:** Alta
- **Narrativa:** Como administrador, quiero asignar y modificar roles de los
  empleados para controlar a qué vistas y operaciones tiene acceso cada
  persona.
- **Criterios de aceptación:**
  - **Escenario 1 — Cambio de rol de un empleado:**
    - **Given** que existe una cuenta de empleado activa (por ejemplo chef o
      encargado de mostrador)
    - **When** el administrador le asigna o modifica el rol y guarda
    - **Then** el sistema actualiza los permisos del empleado y restringe sus
      vistas al nuevo rol
  - **Escenario 2 — Protección de último administrador:**
    - **Given** que el usuario es el único administrador activo del
      establecimiento
    - **When** intenta cambiar su propio rol a otro operativo
    - **Then** el sistema impide dejar el establecimiento sin administrador

#### 3.1.3 Suspender o dar de baja cuentas de exempleados

- **Prioridad:** Media
- **Narrativa:** Como administrador, quiero suspender o dar de baja cuentas de
  exempleados para revocar inmediatamente su acceso al sistema cuando dejan de
  trabajar.
- **Criterios de aceptación:**
  - **Escenario 1 — Suspensión o baja exitosa:**
    - **Given** que un empleado posee una cuenta activa en el establecimiento
    - **When** el administrador suspende o da de baja la cuenta
    - **Then** el sistema invalida sus sesiones activas y bloquea futuros
      inicios de sesión conservando el historial operativo
  - **Escenario 2 — Reactivación posterior si fue suspendida:**
    - **Given** que una cuenta de empleado figura en estado suspendido
    - **When** el administrador decide reactivarla
    - **Then** la cuenta recupera el acceso con su rol asignado

---

## 4. Gestión de inventario

### 4.1 Ingredientes y materia prima

#### 4.1.1 Crear, editar y discontinuar ingredientes del inventario base

- **Prioridad:** Alta
- **Narrativa:** Como administrador, quiero crear, editar y discontinuar
  ingredientes del inventario base para mantener actualizada la materia prima
  del comedor.
- **Criterios de aceptación:**
  - **Escenario 1 — Creación y edición de ingrediente:**
    - **Given** que el administrador está en la sección de inventario
    - **When** crea o edita un ingrediente con nombre, unidad de medida y costo
      unitario válidos
    - **Then** el sistema guarda el ingrediente y lo deja disponible para las
      recetas del chef
  - **Escenario 2 — Discontinuar ingrediente:**
    - **Given** que un ingrediente activo deja de utilizarse
    - **When** el administrador lo marca como discontinuado
    - **Then** el ingrediente deja de ofrecerse en nuevas recetas sin romper
      registros históricos ni pedidos pasados

<!-- markdownlint-disable-next-line MD013 -->
#### 4.1.2 Ingresar y actualizar manualmente el stock inicial de los ingredientes

- **Prioridad:** Alta
- **Narrativa:** Como administrador, quiero ingresar y actualizar manualmente
  el stock de los ingredientes para reflejar la mercadería disponible en
  depósito.
- **Criterios de aceptación:**
  - **Escenario 1 — Actualización manual de stock:**
    - **Given** que el administrador selecciona un ingrediente del inventario
    - **When** ingresa una cantidad válida mayor o igual a cero y guarda
    - **Then** el sistema actualiza el stock disponible y reevalúa
      automáticamente si platos agotados vuelven a estar disponibles
  - **Escenario 2 — Valor de stock negativo:**
    - **Given** que el administrador edita la cantidad en stock
    - **When** ingresa un número negativo
    - **Then** el sistema rechaza el guardado e indica que el stock no puede
      ser menor a cero

#### 4.1.3 Definir el umbral de stock mínimo o crítico para cada ingrediente

- **Prioridad:** Media
- **Narrativa:** Como administrador, quiero definir un umbral mínimo o crítico
  para cada ingrediente para recibir avisos antes de quedarme sin insumos.
- **Criterios de aceptación:**
  - **Escenario 1 — Configuración de umbral crítico:**
    - **Given** que el administrador edita un ingrediente del inventario
    - **When** define un umbral mínimo válido mayor o igual a cero y guarda
    - **Then** el sistema almacena el umbral y lo toma como referencia para las
      alertas de reabastecimiento
  - **Escenario 2 — Umbral inválido:**
    - **Given** que el administrador configura el stock mínimo
    - **When** ingresa un valor negativo o no numérico
    - **Then** el sistema impide guardar y solicita un valor válido

<!-- markdownlint-disable-next-line MD013 -->
#### 4.1.4 Visualizar alertas de reabastecimiento cuando los ingredientes alcanzan su nivel crítico

- **Prioridad:** Media
- **Narrativa:** Como administrador, quiero visualizar alertas cuando los
  ingredientes alcanzan o bajan de su nivel crítico para reponer mercadería a
  tiempo.
- **Criterios de aceptación:**
  - **Escenario 1 — Alerta visible al alcanzar nivel crítico:**
    - **Given** que un ingrediente tiene umbral crítico configurado y su stock
      es menor o igual a ese valor
    - **When** el administrador consulta el panel o inventario
    - **Then** el sistema muestra una alerta destacada de reabastecimiento para
      ese ingrediente
  - **Escenario 2 — Desaparición de alerta tras reposición:**
    - **Given** que un ingrediente mostraba alerta de nivel crítico
    - **When** el administrador actualiza el stock por encima del umbral mínimo
    - **Then** la alerta de reabastecimiento de ese ingrediente se limpia
      automáticamente

---

## 5. Aprobación y costeo de menú

### 5.1 Revisión de las fichas de los platos

#### 5.1.1 Visualizar la lista de platos que están pendientes de revisión

- **Prioridad:** Alta
- **Narrativa:** Como administrador, quiero visualizar la lista de platos
  enviados por el chef que están pendientes de revisión para gestionarlos en
  orden.
- **Criterios de aceptación:**
  - **Escenario 1 — Bandeja con platos pendientes:**
    - **Given** que el chef envió una o más fichas de platos a revisión
    - **When** el administrador accede a la sección de aprobación de menú
    - **Then** el sistema lista todas las fichas en estado "pendiente de
      revisión" con su información resumida
  - **Escenario 2 — Bandeja sin pendientes:**
    - **Given** que no hay fichas en estado "pendiente de revisión"
    - **When** el administrador abre la bandeja
    - **Then** el sistema muestra un estado vacío indicando que no hay platos
      pendientes

<!-- markdownlint-disable-next-line MD013 -->
#### 5.1.2 Revisar los ingredientes, alérgenos y costo de materia prima base de cada plato

- **Prioridad:** Alta
- **Narrativa:** Como administrador, quiero revisar los ingredientes, alérgenos
  y el costo de materia prima base calculado para cada plato antes de fijar su
  precio final.
- **Criterios de aceptación:**
  - **Escenario 1 — Visualización de receta y costo base:**
    - **Given** que el administrador selecciona un plato pendiente de revisión
    - **When** abre la ficha de revisión
    - **Then** el sistema muestra la lista de ingredientes con cantidades, las
      etiquetas de alérgenos y el costo total de materia prima calculado
  - **Escenario 2 — Costo base calculado desde inventario:**
    - **Given** que cada ingrediente de la receta tiene costo unitario en el
      inventario
    - **When** se abre la revisión del plato
    - **Then** el costo de materia prima base coincide con la suma de cada
      ingrediente por la cantidad indicada en la receta

### 5.2 Fijación de precio y publicación

#### 5.2.1 Fijar el precio final de venta al público

- **Prioridad:** Alta
- **Narrativa:** Como administrador, quiero fijar el precio final de venta al
  público de cada plato revisado para asegurar la rentabilidad antes de
  publicarlo.
- **Criterios de aceptación:**
  - **Escenario 1 — Asignación de precio válido:**
    - **Given** que el administrador revisa una ficha de plato pendiente
    - **When** ingresa un precio de venta mayor a cero y guarda
    - **Then** el sistema registra el precio final de venta en la ficha
  - **Escenario 2 — Precio inválido:**
    - **Given** que el administrador ingresa el precio de venta
    - **When** intenta guardar un valor menor o igual a cero o vacío
    - **Then** el sistema rechaza el valor y solicita un precio válido

<!-- markdownlint-disable-next-line MD013 -->
#### 5.2.2 Aprobar el plato para su publicación en el catálogo visible de los comensales

- **Prioridad:** Alta
- **Narrativa:** Como administrador, quiero aprobar un plato ya costeado para
  publicarlo en el catálogo visible de los comensales.
- **Criterios de aceptación:**
  - **Escenario 1 — Aprobación y publicación exitosa:**
    - **Given** que el plato pendiente tiene precio final de venta asignado
    - **When** el administrador aprueba el plato
    - **Then** el estado cambia a "publicado" y el plato pasa a mostrarse en el
      catálogo del establecimiento para los comensales
  - **Escenario 2 — Intento de aprobar sin precio definido:**
    - **Given** que la ficha del plato aún no tiene un precio de venta válido
    - **When** el administrador intenta aprobarla para publicación
    - **Then** el sistema bloquea la aprobación e indica que debe fijar el
      precio primero

#### 5.2.3 Rechazar el plato y devolverlo adjuntando comentarios de corrección

- **Prioridad:** Media
- **Narrativa:** Como administrador, quiero rechazar un plato incompleto o con
  errores adjuntando comentarios de corrección para que el chef pueda ajustarlo
  y reenviarlo.
- **Criterios de aceptación:**
  - **Escenario 1 — Devolución con observaciones:**
    - **Given** que el administrador revisa una ficha pendiente
    - **When** elige rechazarla, escribe un comentario con las correcciones
      necesarias y confirma
    - **Then** el plato sale de la bandeja de pendientes, vuelve al chef con
      estado "requiere corrección" y el comentario visible
  - **Escenario 2 — Rechazo sin comentario explicativo:**
    - **Given** que el administrador intenta rechazar una ficha
    - **When** deja vacío el campo de comentarios de corrección
    - **Then** el sistema exige ingresar el motivo antes de confirmar la
      devolución

### 5.3 Promociones

#### 5.3.1 Configurar el porcentaje de descuento para promociones

- **Prioridad:** Baja
- **Narrativa:** Como administrador, quiero configurar un porcentaje de
  descuento promocional sobre platos publicados para incentivar ventas.
- **Criterios de aceptación:**
  - **Escenario 1 — Aplicación de descuento porcentual válido:**
    - **Given** que el administrador selecciona un plato publicado para crear
      una promoción
    - **When** ingresa un porcentaje de descuento válido (entre 1% y 99%) y
      guarda
    - **Then** el sistema calcula y registra el precio promocional sobre el
      precio de venta del plato
  - **Escenario 2 — Porcentaje fuera de rango:**
    - **Given** que el administrador configura una promoción
    - **When** ingresa un porcentaje menor o igual a 0 o mayor o igual a 100
    - **Then** el sistema rechaza la configuración e informa el rango permitido

#### 5.3.2 Configurar la duración de la promoción

- **Prioridad:** Baja
- **Narrativa:** Como administrador, quiero definir el rango de fechas de inicio
  y fin de una promoción para que se active y finalice automáticamente.
- **Criterios de aceptación:**
  - **Escenario 1 — Vigencia programada de la promoción:**
    - **Given** que el administrador configura una promoción con porcentaje
      válido
    - **When** define fecha de inicio y fecha de fin válidas y guarda
    - **Then** la promoción se muestra activa en el catálogo únicamente durante
      ese rango y revierte al precio regular al vencer
  - **Escenario 2 — Rango de fechas inválido:**
    - **Given** que el administrador define la duración de la promoción
    - **When** la fecha de finalización es anterior a la fecha de inicio
    - **Then** el sistema impide guardar y solicita corregir las fechas

---

## 6. Reportes y métricas

### 6.1 Ventas y demanda

<!-- markdownlint-disable-next-line MD013 -->
#### 6.1.1 Visualizar el total de ingresos y volumen de pedidos filtrado por día, semana o mes

- **Prioridad:** Media
- **Narrativa:** Como administrador, quiero ver los ingresos totales y la
  cantidad de pedidos filtrados por día, semana o mes para analizar la demanda
  y facturación del comedor.
- **Criterios de aceptación:**
  - **Escenario 1 — Consulta por período con pedidos:**
    - **Given** que el establecimiento tiene pedidos pagados registrados
    - **When** el administrador selecciona el filtro de día, semana o mes en el
      reporte de ventas
    - **Then** el sistema muestra la suma total de ingresos y el volumen de
      pedidos correspondiente al período elegido
  - **Escenario 2 — Período sin ventas:**
    - **Given** que en el período seleccionado no se registraron pedidos
      pagados
    - **When** el administrador aplica el filtro
    - **Then** el sistema muestra ingresos en cero y volumen en cero sin errores

### 6.2 Rendimiento del menú

#### 6.2.1 Ver el ranking actualizado de los platos más vendidos

- **Prioridad:** Baja
- **Narrativa:** Como administrador, quiero consultar el ranking de los platos
  más vendidos para identificar cuáles tienen mayor aceptación en el menú.
- **Criterios de aceptación:**
  - **Escenario 1 — Ranking ordenado por unidades vendidas:**
    - **Given** que existen pedidos pagados con distintos platos vendidos
    - **When** el administrador accede al reporte de rendimiento del menú
    - **Then** el sistema muestra los platos ordenados de mayor a menor según la
      cantidad total de unidades vendidas
  - **Escenario 2 — Menú sin ventas registradas:**
    - **Given** que aún no hay ventas en el establecimiento o período filtrado
    - **When** el administrador consulta el ranking
    - **Then** el sistema muestra un estado vacío indicando que no hay datos de
      ventas para rankear

<!-- markdownlint-disable-next-line MD013 -->
#### 6.2.2 Ver el promedio de puntuación (estrellas) de cada plato y leer los comentarios dejados por los comensales

- **Prioridad:** Baja
- **Narrativa:** Como administrador, quiero ver la calificación promedio en
  estrellas de cada plato y leer los comentarios de los comensales para detectar
  oportunidades de mejora en la calidad y el servicio.
- **Criterios de aceptación:**
  - **Escenario 1 — Visualización de promedio y comentarios:**
    - **Given** que los comensales calificaron pedidos entregados con estrellas
      y comentarios
    - **When** el administrador consulta la ficha de métricas de un plato o la
      sección de feedback
    - **Then** el sistema muestra el promedio de estrellas calculado y lista los
      comentarios asociados con su fecha
  - **Escenario 2 — Plato sin calificaciones recibidas:**
    - **Given** que un plato publicado todavía no recibió puntuaciones
    - **When** el administrador consulta sus métricas
    - **Then** el sistema indica que aún no tiene calificaciones ni comentarios
      registrados
