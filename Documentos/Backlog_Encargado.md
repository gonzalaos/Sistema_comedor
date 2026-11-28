# Backlog — Encargado de mostrador

Backlog de historias de usuario generado a partir de
[User_Story_Map_Encargado.md](./User_Story_Map_Encargado.md), organizado por
Actividad, Tarea y Story con criterios de aceptación en formato
`Given / When / Then`.

Todas las historias de este backlog pertenecen al **MVP**, clasificadas
internamente por prioridad (**Alta**, **Media** o **Baja**).

## Resumen de historias

<!-- markdownlint-disable MD013 -->

| ID | Story | Actividad | Prioridad |
| :--- | :--- | :--- | :--- |
| 1.1.1 | Ingresar con credenciales de encargado de mostrador | 1. Autenticación y acceso | Alta |
| 1.2.1 | Recuperar contraseña vía email | 1. Autenticación y acceso | Media |
| 1.3.1 | Ser redirigido a la vista de encargado de mostrador | 1. Autenticación y acceso | Alta |
| 2.1.1 | Visualizar en tiempo real la lista de pedidos que la cocina marcó como "listos" | 2. Gestión de despacho y monitoreo | Alta |
| 2.1.2 | Ver detalles rápidos del pedido | 2. Gestión de despacho y monitoreo | Media |
| 3.1.1 | Verificar oralmente el código numérico del pedido para confirmar la entrega | 3. Validación de retiro | Alta |
| 3.2.1 | Confirmar la entrega tras validar el código con el comensal y visualizar la confirmación | 3. Validación de retiro | Alta |
| 3.2.2 | Marcar el pedido como "entregado" para sacarlo de la cola activa | 3. Validación de retiro | Alta |

<!-- markdownlint-enable MD013 -->

---

## 1. Autenticación y acceso

### 1.1 Inicio de sesión

#### 1.1.1 Ingresar con credenciales de encargado de mostrador

- **Prioridad:** Alta
- **Narrativa:** Como encargado de mostrador, quiero iniciar sesión con mis
  credenciales para gestionar la entrega de pedidos del establecimiento.
- **Criterios de aceptación:**
  - **Escenario 1 — Acceso exitoso de encargado:**
    - **Given** que el encargado tiene una cuenta activa con rol encargado de
      mostrador
    - **When** ingresa su email y contraseña válidos en el inicio de sesión
    - **Then** el sistema autentica su usuario y habilita su sesión
  - **Escenario 2 — Credenciales inválidas o cuenta dada de baja:**
    - **Given** que las credenciales son erróneas o la cuenta fue suspendida
    - **When** intenta iniciar sesión
    - **Then** el sistema deniega el ingreso y muestra un mensaje informativo

### 1.2 Recuperar contraseña

#### 1.2.1 Recuperar contraseña vía email

- **Prioridad:** Media
- **Narrativa:** Como encargado de mostrador, quiero recuperar mi contraseña
  por email para restablecer el acceso si olvido mi clave.
- **Criterios de aceptación:**
  - **Escenario 1 — Envío de enlace de recuperación:**
    - **Given** que el encargado solicita recuperar su contraseña
    - **When** ingresa el email asociado a su cuenta
    - **Then** el sistema envía un enlace de restablecimiento temporal a ese
      correo
  - **Escenario 2 — Actualización de clave con token válido:**
    - **Given** que el encargado ingresó mediante un enlace vigente
    - **When** define y confirma una nueva contraseña válida
    - **Then** el sistema guarda la nueva clave y permite iniciar sesión con
      ella

### 1.3 Ruteo de vistas

#### 1.3.1 Ser redirigido a la vista de encargado de mostrador

- **Prioridad:** Alta
- **Narrativa:** Como encargado autenticado, quiero ser redirigido
  automáticamente a la vista de mostrador para ver de inmediato los pedidos
  listos para entregar.
- **Criterios de aceptación:**
  - **Escenario 1 — Redirección automática al panel de despacho:**
    - **Given** que el usuario inició sesión con rol encargado de mostrador
    - **When** se completa la autenticación
    - **Then** el sistema lo redirige directamente a la vista de mostrador
  - **Escenario 2 — Bloqueo de rutas sin permiso:**
    - **Given** que el encargado tiene sesión activa
    - **When** intenta acceder por URL a vistas de cocina o administración
    - **Then** el sistema restringe el acceso y lo redirige a su vista de
      mostrador

---

## 2. Gestión de despacho y monitoreo

### 2.1 Cola de pedidos listos

<!-- markdownlint-disable-next-line MD013 -->
#### 2.1.1 Visualizar en tiempo real la lista de pedidos que la cocina marcó como "listos"

- **Prioridad:** Alta
- **Narrativa:** Como encargado de mostrador, quiero ver en tiempo real los
  pedidos que la cocina marcó como "listos" para llamarlos y entregarlos sin
  demoras.
- **Criterios de aceptación:**
  - **Escenario 1 — Actualización automática desde cocina:**
    - **Given** que el encargado tiene abierta la vista de cola de pedidos
      listos
    - **When** el chef marca un pedido como "listo"
    - **Then** el pedido aparece automáticamente en la cola de mostrador sin
      necesidad de recargar la página
  - **Escenario 2 — Cola de despacho vacía:**
    - **Given** que no hay pedidos en estado "listo" pendientes de retiro
    - **When** el encargado observa la cola
    - **Then** el sistema muestra un mensaje indicando que no hay pedidos
      pendientes de entrega

#### 2.1.2 Ver detalles rápidos del pedido

- **Prioridad:** Media
- **Narrativa:** Como encargado de mostrador, quiero ver los detalles rápidos
  de cada pedido listo para identificar fácilmente qué platos debo entregar al
  comensal.
- **Criterios de aceptación:**
  - **Escenario 1 — Visualización de resumen en tarjeta:**
    - **Given** que existen pedidos en la cola de "listos"
    - **When** el encargado selecciona o inspecciona un pedido
    - **Then** el sistema muestra el número de ticket, los platos incluidos,
      las cantidades y el identificador del comensal
  - **Escenario 2 — Pedido con múltiples ítems:**
    - **Given** que un pedido tiene varios platos y unidades distintas
    - **When** el encargado abre sus detalles rápidos
    - **Then** se visualizan todos los ítems con sus cantidades exactas para
      verificar la bandeja antes de entregar

---

## 3. Validación de retiro

### 3.1 Verificación oral

<!-- markdownlint-disable-next-line MD013 -->
#### 3.1.1 Verificar oralmente el código numérico del pedido para confirmar la entrega

- **Prioridad:** Alta
- **Narrativa:** Como encargado de mostrador, quiero contrastar el código
  numérico que me indica oralmente el comensal contra el pedido en pantalla
  para asegurar que entrego el pedido correcto a la persona indicada.
- **Criterios de aceptación:**
  - **Escenario 1 — Código coincidente con el pedido:**
    - **Given** que un pedido está en la cola de "listos" y el comensal dicta su
      código numérico en mostrador
    - **When** el encargado ingresa o verifica el código numérico en la vista de
      validación
    - **Then** el sistema valida la coincidencia y habilita la confirmación de
      entrega
  - **Escenario 2 — Código incorrecto o inexistente:**
    - **Given** que el encargado verifica un código en mostrador
    - **When** el número ingresado no coincide con el pedido seleccionado ni
      con pedidos listos activos
    - **Then** el sistema rechaza la validación, muestra una advertencia de
      código incorrecto y no marca la entrega

### 3.2 Confirmación de entrega

<!-- markdownlint-disable-next-line MD013 -->
#### 3.2.1 Confirmar la entrega tras validar el código con el comensal y visualizar la confirmación

- **Prioridad:** Alta
- **Narrativa:** Como encargado de mostrador, quiero confirmar la entrega luego
  de validar el código del comensal y ver una confirmación visual para cerrar el
  retiro con certeza.
- **Criterios de aceptación:**
  - **Escenario 1 — Confirmación exitosa con código validado:**
    - **Given** que el código numérico del comensal fue validado correctamente
    - **When** el encargado confirma la entrega del pedido
    - **Then** el sistema registra la fecha y hora de entrega, muestra un
      mensaje de confirmación en pantalla y habilita la calificación al
      comensal
  - **Escenario 2 — Intento de confirmar sin código validado:**
    - **Given** que el código de retiro aún no fue validado
    - **When** el encargado intenta confirmar la entrega
    - **Then** el sistema impide completar la entrega hasta realizar la
      validación

#### 3.2.2 Marcar el pedido como "entregado" para sacarlo de la cola activa

- **Prioridad:** Alta
- **Narrativa:** Como encargado de mostrador, quiero que el pedido confirmado
  pase a estado "entregado" y salga de la cola activa para mantener el listado
  de mostrador limpio y actualizado.
- **Criterios de aceptación:**
  - **Escenario 1 — Retiro de la cola activa al confirmar entrega:**
    - **Given** que se confirmó la entrega de un pedido tras validar su código
    - **When** el sistema procesa el cambio de estado a "entregado"
    - **Then** el pedido desaparece de la cola activa de mostrador y queda
      registrado en el historial como entregado
  - **Escenario 2 — Evitar doble entrega:**
    - **Given** que un pedido ya fue marcado como "entregado"
    - **When** se intenta reutilizar el mismo código numérico en mostrador
    - **Then** el sistema informa que el pedido ya fue retirado y no permite
      confirmarlo nuevamente
