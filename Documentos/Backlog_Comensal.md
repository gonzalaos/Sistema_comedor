# Backlog — Comensal

Backlog de historias de usuario generado a partir de
[User_Story_Map_Comensal.md](./User_Story_Map_Comensal.md), organizado por
Actividad, Tarea y Story con criterios de aceptación en formato
`Given / When / Then`.

Todas las historias de este backlog pertenecen al **MVP**, clasificadas
internamente por prioridad (**Alta**, **Media** o **Baja**).

## Resumen de historias

<!-- markdownlint-disable MD013 -->

| ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- |
| 1.1.1 | Crear cuenta con email y contraseña | 1. Autenticación y gestión de usuario | Alta |
| 1.2.1 | Iniciar sesión con email y contraseña | 1. Autenticación y gestión de usuario | Alta |
| 1.3.1 | Recuperar contraseña vía email | 1. Autenticación y gestión de usuario | Media |
| 1.4.1 | Editar nombre, apellido y email | 1. Autenticación y gestión de usuario | Media |
| 1.4.2 | Configurar restricciones alimentarias y preferencias de dietas | 1. Autenticación y gestión de usuario | Baja |
| 1.4.3 | Editar foto, edad, género y domicilio | 1. Autenticación y gestión de usuario | Baja |
| 1.5.1 | Seleccionar establecimiento manualmente buscando por nombre | 1. Autenticación y gestión de usuario | Alta |
| 2.1.1 | Ver catálogo del establecimiento seleccionado | 2. Buscar plato en el catálogo | Alta |
| 2.1.2 | Mostrar como agotados los platos sin stock automáticamente | 2. Buscar plato en el catálogo | Alta |
| 2.2.1 | Aplicar automáticamente los filtros guardados en el perfil del usuario | 2. Buscar plato en el catálogo | Baja |
| 2.2.2 | Ingresar filtros manuales | 2. Buscar plato en el catálogo | Media |
| 2.2.3 | Buscar plato por nombre | 2. Buscar plato en el catálogo | Alta |
| 3.1.1 | Visualizar nombre, foto y descripción detallada del plato | 3. Ver detalle del plato | Alta |
| 3.1.2 | Ver lista de ingredientes y etiquetas de alérgenos | 3. Ver detalle del plato | Media |
| 3.1.3 | Ver precio del plato | 3. Ver detalle del plato | Alta |
| 4.1.1 | Agregar plato al carrito | 4. Agregar plato y configurar pedido | Alta |
| 4.1.2 | Ver cantidad de platos agregados y precio total acumulado | 4. Agregar plato y configurar pedido | Alta |
| 4.1.3 | Agregar y quitar cantidades de los platos ya agregados | 4. Agregar plato y configurar pedido | Alta |
| 5.1.1 | Pagar el pedido con Mercado Pago | 5. Pagar pedido | Alta |
| 5.2.1 | Ver confirmación de pago exitosa y recibir comprobante por email | 5. Pagar pedido | Alta |
| 5.2.2 | Ver estado actual del pedido y tiempo estimado de espera | 5. Pagar pedido | Media |
| 5.2.3 | Ver actualización reactiva del tiempo ante demoras | 5. Pagar pedido | Baja |
| 6.1.1 | Visualizar el código para validar el retiro en mostrador | 6. Retirar pedido | Alta |
| 7.1.1 | Dejar una puntuación de 1 a 5 estrellas al pedido retirado | 7. Sistema de calificación | Baja |
| 7.1.2 | Dejar un comentario escrito sobre la calidad de la comida o el servicio | 7. Sistema de calificación | Baja |

<!-- markdownlint-enable MD013 -->

---

## 1. Autenticación y gestión de usuario

### 1.1 Registrarse

#### 1.1.1 Crear cuenta con email y contraseña

- **Prioridad:** Alta
- **Narrativa:** Como comensal nuevo, quiero crear una cuenta con email y
  contraseña para acceder al sistema y realizar pedidos.
- **Criterios de aceptación:**
  - **Escenario 1 — Registro exitoso:**
    - **Given** que el visitante está en el formulario de registro y el email no
      está registrado
    - **When** ingresa un email válido y una contraseña que cumple la política
      mínima de seguridad
    - **And** confirma el registro
    - **Then** el sistema crea la cuenta con rol comensal y lo redirige a la
      pantalla principal
  - **Escenario 2 — Email ya existente:**
    - **Given** que ya existe una cuenta asociada al email ingresado
    - **When** el visitante intenta registrarse con ese email
    - **Then** el sistema rechaza el registro y muestra un mensaje indicando que
      el email ya está en uso
  - **Escenario 3 — Datos inválidos:**
    - **Given** que el visitante está en el formulario de registro
    - **When** ingresa un email con formato inválido o una contraseña que no
      cumple la longitud mínima
    - **Then** el sistema impide enviar el formulario y detalla el error en
      cada campo

### 1.2 Inicio de sesión

#### 1.2.1 Iniciar sesión con email y contraseña

- **Prioridad:** Alta
- **Narrativa:** Como comensal registrado, quiero iniciar sesión con mi email y
  contraseña para consultar el catálogo y gestionar mis pedidos.
- **Criterios de aceptación:**
  - **Escenario 1 — Inicio de sesión exitoso:**
    - **Given** que el comensal tiene una cuenta activa en el sistema
    - **When** ingresa su email y contraseña correctos en el login
    - **Then** el sistema autentica su sesión y lo redirige a la vista de
      comensal
  - **Escenario 2 — Credenciales incorrectas:**
    - **Given** que el comensal está en la pantalla de inicio de sesión
    - **When** ingresa un email inexistente o una contraseña incorrecta
    - **Then** el sistema deniega el acceso y muestra un mensaje genérico de
      credenciales inválidas

### 1.3 Recuperar contraseña

#### 1.3.1 Recuperar contraseña vía email

- **Prioridad:** Media
- **Narrativa:** Como comensal, quiero recuperar mi contraseña mediante mi
  email para volver a ingresar si la olvido.
- **Criterios de aceptación:**
  - **Escenario 1 — Solicitud de recuperación válida:**
    - **Given** que el comensal está en la opción de recuperar contraseña
    - **When** ingresa su email registrado y solicita el restablecimiento
    - **Then** el sistema envía un enlace temporal de recuperación a ese correo
      y muestra una confirmación
  - **Escenario 2 — Restablecimiento con enlace válido:**
    - **Given** que el comensal abrió un enlace de recuperación vigente
    - **When** define una nueva contraseña válida y la confirma
    - **Then** el sistema actualiza la contraseña e invalida el enlace usado
  - **Escenario 3 — Enlace expirado o inválido:**
    - **Given** que el enlace de recuperación venció o ya fue utilizado
    - **When** el comensal intenta definir una nueva contraseña
    - **Then** el sistema rechaza la operación y le ofrece solicitar un nuevo
      enlace

### 1.4 Perfil y preferencias

#### 1.4.1 Editar nombre, apellido y email

- **Prioridad:** Media
- **Narrativa:** Como comensal autenticado, quiero editar mi nombre, apellido y
  email para mantener actualizados mis datos de contacto.
- **Criterios de aceptación:**
  - **Escenario 1 — Actualización exitosa:**
    - **Given** que el comensal está en la sección de edición de perfil
    - **When** modifica su nombre, apellido o email por valores válidos y
      guarda los cambios
    - **Then** el sistema persiste los datos actualizados y muestra confirmación
  - **Escenario 2 — Email duplicado o inválido:**
    - **Given** que el comensal intenta cambiar su email en el perfil
    - **When** ingresa un email con formato inválido o ya asignado a otra
      cuenta
    - **Then** el sistema no guarda el cambio y muestra el motivo del rechazo

#### 1.4.2 Configurar restricciones alimentarias y preferencias de dietas

- **Prioridad:** Baja
- **Narrativa:** Como comensal, quiero configurar mis restricciones
  alimentarias y preferencias de dieta para filtrar automáticamente los platos
  acordes a mis necesidades.
- **Criterios de aceptación:**
  - **Escenario 1 — Guardado de preferencias:**
    - **Given** que el comensal accede a sus preferencias alimentarias
    - **When** selecciona etiquetas de dieta o alérgenos a evitar y guarda
    - **Then** el sistema asocia esas preferencias a su perfil para futuras
      consultas en el catálogo
  - **Escenario 2 — Modificación o limpieza de preferencias:**
    - **Given** que el comensal tiene restricciones previamente guardadas
    - **When** desmarca todas o parte de las opciones y guarda los cambios
    - **Then** el sistema actualiza la lista de restricciones activas en su
      perfil

#### 1.4.3 Editar foto, edad, género y domicilio

- **Prioridad:** Baja
- **Narrativa:** Como comensal, quiero editar mi foto, edad, género y
  domicilio para completar mi perfil personal.
- **Criterios de aceptación:**
  - **Escenario 1 — Actualización de datos opcionales:**
    - **Given** que el comensal está en la pantalla de su perfil
    - **When** carga una imagen válida y actualiza edad, género y domicilio
    - **Then** el sistema guarda la información y muestra los nuevos valores
  - **Escenario 2 — Validación de imagen y edad:**
    - **Given** que el comensal edita su perfil
    - **When** sube un archivo con formato no permitido o ingresa una edad
      negativa o fuera de rango lógico
    - **Then** el sistema rechaza el guardado e informa los campos a corregir

### 1.5 Selección de establecimiento

#### 1.5.1 Seleccionar establecimiento manualmente buscando por nombre

- **Prioridad:** Alta
- **Narrativa:** Como comensal, quiero buscar y seleccionar manualmente un
  establecimiento por su nombre para ver el menú del comedor correspondiente.
- **Criterios de aceptación:**
  - **Escenario 1 — Búsqueda y selección exitosa:**
    - **Given** que existen establecimientos activos cargados en la plataforma
    - **When** el comensal escribe parte del nombre y selecciona un
      establecimiento de la lista de resultados
    - **Then** el sistema establece ese establecimiento como activo y carga su
      catálogo
  - **Escenario 2 — Búsqueda sin coincidencias:**
    - **Given** que el comensal busca un establecimiento por nombre
    - **When** el texto ingresado no coincide con ningún establecimiento activo
    - **Then** el sistema informa que no se encontraron establecimientos para
      esa búsqueda

---

## 2. Buscar plato en el catálogo

### 2.1 Visualización del catálogo

#### 2.1.1 Ver catálogo del establecimiento seleccionado

- **Prioridad:** Alta
- **Narrativa:** Como comensal, quiero visualizar el catálogo de platos del
  establecimiento seleccionado para explorar las opciones disponibles.
- **Criterios de aceptación:**
  - **Escenario 1 — Catálogo con platos publicados:**
    - **Given** que el comensal seleccionó un establecimiento con platos
      aprobados y publicados
    - **When** accede a la vista del catálogo
    - **Then** el sistema muestra la lista de platos publicados de ese
      establecimiento con su información resumida
  - **Escenario 2 — Catálogo sin platos publicados:**
    - **Given** que el establecimiento seleccionado no tiene platos publicados
    - **When** el comensal ingresa al catálogo
    - **Then** el sistema muestra un estado vacío indicando que aún no hay
      platos disponibles

#### 2.1.2 Mostrar como agotados los platos sin stock automáticamente

- **Prioridad:** Alta
- **Narrativa:** Como comensal, quiero ver marcados como agotados los platos
  cuyos ingredientes no tienen stock suficiente para no intentar pedir opciones
  no disponibles.
- **Criterios de aceptación:**
  - **Escenario 1 — Plato marcado automáticamente como agotado:**
    - **Given** que al menos un ingrediente requerido por un plato alcanzó
      stock insuficiente tras confirmaciones previas
    - **When** el comensal visualiza el catálogo
    - **Then** el sistema muestra el plato con la etiqueta "Agotado" y
      deshabilita la opción de agregarlo al carrito
  - **Escenario 2 — Reposición de stock:**
    - **Given** que un plato estaba marcado como agotado
    - **When** el administrador actualiza el stock permitiendo prepararlo
    - **Then** el plato vuelve a mostrarse disponible en el catálogo

### 2.2 Filtros y búsqueda

<!-- markdownlint-disable-next-line MD013 -->
#### 2.2.1 Aplicar automáticamente los filtros guardados en el perfil del usuario

- **Prioridad:** Baja
- **Narrativa:** Como comensal con restricciones guardadas, quiero que el
  catálogo aplique automáticamente mis preferencias al abrirlo para ver solo
  platos compatibles por defecto.
- **Criterios de aceptación:**
  - **Escenario 1 — Aplicación automática al ingresar al catálogo:**
    - **Given** que el comensal tiene restricciones alimentarias o de dieta
      configuradas en su perfil
    - **When** abre el catálogo del establecimiento
    - **Then** el sistema preaplica esos filtros, muestra los platos
      compatibles e indica los filtros activos
  - **Escenario 2 — Posibilidad de desactivar filtros automáticos:**
    - **Given** que los filtros del perfil están preaplicados en el catálogo
    - **When** el comensal limpia o desactiva un filtro manualmente
    - **Then** el catálogo actualiza la vista mostrando también los platos
      antes excluidos sin borrar su perfil

#### 2.2.2 Ingresar filtros manuales

- **Prioridad:** Media
- **Narrativa:** Como comensal, quiero aplicar filtros manuales en el catálogo
  para acotar los platos según dieta, alérgenos o disponibilidad.
- **Criterios de aceptación:**
  - **Escenario 1 — Filtrado manual con resultados:**
    - **Given** que el comensal se encuentra en el catálogo de platos
    - **When** selecciona uno o más filtros manuales
    - **Then** el sistema muestra únicamente los platos que cumplen todos los
      criterios seleccionados
  - **Escenario 2 — Combinación sin resultados:**
    - **Given** que el comensal aplica filtros manuales en el catálogo
    - **When** ningún plato cumple la combinación elegida
    - **Then** el sistema muestra un aviso de sin resultados con la opción de
      limpiar filtros

#### 2.2.3 Buscar plato por nombre

- **Prioridad:** Alta
- **Narrativa:** Como comensal, quiero buscar platos por nombre para encontrar
  rápidamente el plato que deseo pedir.
- **Criterios de aceptación:**
  - **Escenario 1 — Búsqueda con coincidencias:**
    - **Given** que el comensal está en el catálogo del establecimiento
    - **When** escribe el nombre o parte del nombre de un plato en el buscador
    - **Then** el sistema filtra y muestra los platos cuyo nombre coincide con
      el término ingresado
  - **Escenario 2 — Búsqueda sin resultados:**
    - **Given** que el comensal ingresa un término en el buscador del catálogo
    - **When** ningún plato coincide con la búsqueda
    - **Then** el sistema informa que no hay platos coincidentes

---

## 3. Ver detalle del plato

### 3.1 Información general

#### 3.1.1 Visualizar nombre, foto y descripción detallada del plato

- **Prioridad:** Alta
- **Narrativa:** Como comensal, quiero ver el nombre, la foto y la descripción
  detallada de un plato antes de agregarlo al pedido para saber qué incluye.
- **Criterios de aceptación:**
  - **Escenario 1 — Visualización completa de la ficha:**
    - **Given** que el comensal selecciona un plato del catálogo
    - **When** se abre la vista de detalle del plato
    - **Then** el sistema muestra el nombre, la fotografía y la descripción
      completa del plato
  - **Escenario 2 — Plato sin imagen cargada:**
    - **Given** que el plato seleccionado no posee una foto propia cargada
    - **When** el comensal abre su detalle
    - **Then** el sistema muestra una imagen de respaldo junto al nombre y la
      descripción sin errores visuales

#### 3.1.2 Ver lista de ingredientes y etiquetas de alérgenos

- **Prioridad:** Media
- **Narrativa:** Como comensal, quiero ver los ingredientes y etiquetas de
  alérgenos del plato para asegurarme de que puedo consumirlo sin riesgos.
- **Criterios de aceptación:**
  - **Escenario 1 — Visualización de ingredientes y alérgenos:**
    - **Given** que el plato tiene ingredientes, alérgenos y estilo dietario
      cargados
    - **When** el comensal consulta el detalle del plato
    - **Then** el sistema lista los ingredientes y resalta las etiquetas de
      alérgenos y dieta
  - **Escenario 2 — Plato sin alérgenos declarados:**
    - **Given** que el plato no tiene etiquetas de alérgenos asociadas
    - **When** el comensal abre el detalle
    - **Then** el sistema muestra la lista de ingredientes e indica que no hay
      alérgenos registrados

#### 3.1.3 Ver precio del plato

- **Prioridad:** Alta
- **Narrativa:** Como comensal, quiero visualizar el precio vigente del plato
  en su detalle para conocer su costo antes de agregarlo al carrito.
- **Criterios de aceptación:**
  - **Escenario 1 — Precio regular visible:**
    - **Given** que el plato tiene un precio de venta aprobado
    - **When** el comensal abre la vista de detalle
    - **Then** el sistema muestra el precio unitario en el formato de moneda
      correspondiente
  - **Escenario 2 — Plato con promoción activa:**
    - **Given** que el plato tiene una promoción vigente configurada por el
      administrador
    - **When** el comensal abre su detalle
    - **Then** el sistema muestra el precio promocional aplicado junto al
      descuento o precio original

---

## 4. Agregar plato y configurar pedido

### 4.1 Gestión del carrito

#### 4.1.1 Agregar plato al carrito

- **Prioridad:** Alta
- **Narrativa:** Como comensal, quiero agregar un plato disponible al carrito
  para armar mi pedido.
- **Criterios de aceptación:**
  - **Escenario 1 — Agregar plato disponible:**
    - **Given** que el plato tiene stock disponible y el establecimiento está
      dentro del horario operativo
    - **When** el comensal presiona la acción para agregar el plato al carrito
    - **Then** el sistema añade el plato con cantidad inicial 1 y confirma la
      acción
  - **Escenario 2 — Intento de agregar plato agotado:**
    - **Given** que el plato está marcado como agotado
    - **When** el comensal visualiza el plato
    - **Then** el botón de agregar permanece deshabilitado y no permite sumarlo
      al carrito

#### 4.1.2 Ver cantidad de platos agregados y precio total acumulado

- **Prioridad:** Alta
- **Narrativa:** Como comensal, quiero ver la cantidad total de platos y el
  monto acumulado en mi carrito para controlar el costo de mi pedido.
- **Criterios de aceptación:**
  - **Escenario 1 — Resumen actualizado con ítems:**
    - **Given** que el comensal tiene uno o más platos agregados al carrito
    - **When** consulta el indicador o la vista del carrito
    - **Then** el sistema muestra la cantidad total de unidades y la suma exacta
      de los subtotales
  - **Escenario 2 — Carrito vacío:**
    - **Given** que el comensal aún no agregó platos o eliminó todos los ítems
    - **When** abre el carrito
    - **Then** el sistema muestra cantidad 0, total en cero y un mensaje de
      carrito vacío

#### 4.1.3 Agregar y quitar cantidades de los platos ya agregados

- **Prioridad:** Alta
- **Narrativa:** Como comensal, quiero aumentar o disminuir la cantidad de los
  platos en mi carrito para ajustar mi pedido antes de pagar.
- **Criterios de aceptación:**
  - **Escenario 1 — Incrementar cantidad:**
    - **Given** que un plato está en el carrito con una cantidad menor al stock
      disponible
    - **When** el comensal presiona incrementar cantidad
    - **Then** el sistema suma 1 unidad y recalcula el subtotal y total
  - **Escenario 2 — Disminuir cantidad hasta eliminar:**
    - **Given** que un plato tiene cantidad 1 en el carrito
    - **When** el comensal presiona disminuir cantidad o quitar
    - **Then** el sistema elimina el plato del carrito y recalcula el total
  - **Escenario 3 — Límite de stock al incrementar:**
    - **Given** que la cantidad en el carrito alcanza el máximo permitido por
      stock de ingredientes
    - **When** el comensal intenta agregar una unidad adicional
    - **Then** el sistema bloquea el incremento e informa disponibilidad
      insuficiente

---

## 5. Pagar pedido

### 5.1 Métodos de pago

#### 5.1.1 Pagar el pedido con Mercado Pago

- **Prioridad:** Alta
- **Narrativa:** Como comensal, quiero pagar mi pedido a través de Mercado Pago
  para completar la compra de forma online.
- **Criterios de aceptación:**
  - **Escenario 1 — Pago aprobado con Mercado Pago:**
    - **Given** que el comensal tiene platos válidos en el carrito y Mercado
      Pago está habilitado en el establecimiento
    - **When** inicia el pago y completa la transacción en Mercado Pago con
      resultado aprobado
    - **Then** el sistema registra el pedido como pagado, genera el ticket y
      dispara el descuento automático de stock
  - **Escenario 2 — Pago rechazado o cancelado:**
    - **Given** que el comensal inició el checkout con Mercado Pago
    - **When** la pasarela devuelve pago rechazado o el usuario cancela
    - **Then** el sistema no crea el pedido pagado, mantiene el carrito intacto
      y le permite reintentar
  - **Escenario 3 — Método de pago deshabilitado:**
    - **Given** que el administrador deshabilitó el método de pago online
    - **When** el comensal intenta avanzar al checkout
    - **Then** el sistema informa que el método de pago no está disponible en
      ese establecimiento

### 5.2 Estado

#### 5.2.1 Ver confirmación de pago exitosa y recibir comprobante por email

- **Prioridad:** Alta
- **Narrativa:** Como comensal, quiero ver la confirmación en pantalla y
  recibir un comprobante por email tras pagar para tener respaldo de mi compra.
- **Criterios de aceptación:**
  - **Escenario 1 — Confirmación y envío de comprobante:**
    - **Given** que el pago fue aprobado por la pasarela
    - **When** el comensal retorna a la aplicación
    - **Then** el sistema muestra la pantalla de pago exitoso con el resumen del
      pedido y envía el comprobante al email de su cuenta
  - **Escenario 2 — Fallo en el envío de email:**
    - **Given** que el pago fue aprobado pero el servicio de correo falla
    - **When** se completa el registro del pedido
    - **Then** el sistema muestra igualmente la confirmación en pantalla y
      registra el reintento del envío sin perder el pedido

#### 5.2.2 Ver estado actual del pedido y tiempo estimado de espera

- **Prioridad:** Media
- **Narrativa:** Como comensal, quiero ver el estado actual de mi pedido y su
  tiempo estimado de espera para saber cuándo acercarme a retirar.
- **Criterios de aceptación:**
  - **Escenario 1 — Seguimiento de estados del pedido:**
    - **Given** que el comensal tiene un pedido pagado activo
    - **When** consulta la vista de seguimiento del pedido
    - **Then** el sistema muestra el estado vigente (pendiente, en preparación,
      listo o entregado) y el tiempo estimado de espera
  - **Escenario 2 — Actualización al pasar a listo:**
    - **Given** que el comensal está viendo su pedido en preparación
    - **When** el chef marca el pedido como "listo"
    - **Then** el estado del pedido se actualiza a "listo para retirar"

#### 5.2.3 Ver actualización reactiva del tiempo ante demoras

- **Prioridad:** Baja
- **Narrativa:** Como comensal, quiero ver actualizado en tiempo real el tiempo
  estimado si hay demoras en cocina para no esperar innecesariamente en el
  mostrador.
- **Criterios de aceptación:**
  - **Escenario 1 — Recálculo reactivo por demora en cocina:**
    - **Given** que el comensal tiene abierta la vista de seguimiento de su
      pedido en preparación
    - **When** el pedido supera el tiempo estimado inicial o la cocina registra
      una demora
    - **Then** la interfaz actualiza el tiempo estimado sin necesidad de
      recargar la página y señala la demora
  - **Escenario 2 — Finalización de la espera:**
    - **Given** que el pedido mostraba un tiempo demorado
    - **When** pasa a estado "listo"
    - **Then** el contador de demora se detiene y se notifica que ya puede
      retirarse

---

## 6. Retirar pedido

### 6.1 Proceso de retiro

#### 6.1.1 Visualizar el código para validar el retiro en mostrador

- **Prioridad:** Alta
- **Narrativa:** Como comensal, quiero visualizar el código numérico de mi
  pedido para dictárselo al encargado de mostrador al momento del retiro.
- **Criterios de aceptación:**
  - **Escenario 1 — Código visible en pedido activo:**
    - **Given** que el comensal tiene un pedido confirmado pendiente de entrega
    - **When** accede al detalle o estado de su pedido
    - **Then** el sistema muestra de forma destacada el código numérico único de
      retiro
  - **Escenario 2 — Pedido ya entregado:**
    - **Given** que el encargado marcó el pedido como "entregado"
    - **When** el comensal consulta el pedido en su historial
    - **Then** el sistema indica que el pedido ya fue retirado y no queda como
      retiro pendiente

---

## 7. Sistema de calificación

### 7.1 Feedback

#### 7.1.1 Dejar una puntuación de 1 a 5 estrellas al pedido retirado

- **Prioridad:** Baja
- **Narrativa:** Como comensal, quiero calificar con 1 a 5 estrellas un pedido
  ya retirado para aportar feedback sobre la comida recibida.
- **Criterios de aceptación:**
  - **Escenario 1 — Calificación válida en pedido retirado:**
    - **Given** que el pedido está en estado "entregado" y aún no fue
      calificado
    - **When** el comensal selecciona una puntuación entre 1 y 5 estrellas y
      envía
    - **Then** el sistema guarda la puntuación y actualiza el promedio de los
      platos incluidos
  - **Escenario 2 — Restricción para pedidos no entregados o ya calificados:**
    - **Given** que el pedido todavía no fue retirado o ya recibió calificación
    - **When** el comensal consulta ese pedido
    - **Then** el sistema no permite enviar una nueva puntuación

<!-- markdownlint-disable-next-line MD013 -->
#### 7.1.2 Dejar un comentario escrito sobre la calidad de la comida o el servicio

- **Prioridad:** Baja
- **Narrativa:** Como comensal, quiero escribir un comentario sobre la calidad
  de la comida o el servicio para detallar mi experiencia al establecimiento.
- **Criterios de aceptación:**
  - **Escenario 1 — Envío de comentario junto a la calificación:**
    - **Given** que el comensal califica un pedido entregado
    - **When** escribe un comentario dentro del límite de caracteres y envía
    - **Then** el sistema almacena el comentario para que pueda ser consultado
      en los reportes del administrador
  - **Escenario 2 — Comentario vacío o fuera de límite:**
    - **Given** que el comensal está en el formulario de feedback
    - **When** intenta enviar solo espacios en blanco o supera el máximo de
      caracteres permitido
    - **Then** el sistema valida el campo y solicita ajustar el texto antes de
      guardar
