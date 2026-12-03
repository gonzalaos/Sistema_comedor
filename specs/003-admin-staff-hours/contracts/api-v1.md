# API Contracts v1: Admin Staff Management & Establishment Operating Hours

**Feature**: `003-admin-staff-hours`
**Base Path**: `/api/v1`
**Authentication**: `Authorization: Bearer <jwt>` (`ROLE_ADMIN` exclusively for `/api/v1/admin/**`; `ROLE_ADMIN | ROLE_CHEF | ROLE_COUNTER_MANAGER` for `/api/v1/staff/me`)
**Error Language**: All user-facing `message` and `fieldErrors` values MUST be in Spanish.

---

## 1. Operating Hours Management (`Administrador 2.1.1`)

### 1.1 Get Establishment Operating Hours

- **Endpoint**: `GET /api/v1/admin/establishment/operating-hours`
- **Access**: Authenticated `ROLE_ADMIN` (scoped strictly to caller's `establishmentId`)
- **Success Response (`200 OK`)**:

```json
{
  "establishmentId": "a1b2c3d4-0000-4000-8000-000000000001",
  "establishmentName": "Comedor Central",
  "timezone": "America/Argentina/Buenos_Aires",
  "openNow": true,
  "days": [
    { "dayOfWeek": "MONDAY", "open": true, "openTime": "08:00", "closeTime": "16:00" },
    { "dayOfWeek": "TUESDAY", "open": true, "openTime": "08:00", "closeTime": "16:00" },
    { "dayOfWeek": "WEDNESDAY", "open": true, "openTime": "08:00", "closeTime": "16:00" },
    { "dayOfWeek": "THURSDAY", "open": true, "openTime": "08:00", "closeTime": "16:00" },
    { "dayOfWeek": "FRIDAY", "open": true, "openTime": "08:00", "closeTime": "15:30" },
    { "dayOfWeek": "SATURDAY", "open": false, "openTime": null, "closeTime": null },
    { "dayOfWeek": "SUNDAY", "open": false, "openTime": null, "closeTime": null }
  ]
}
```

### 1.2 Update Weekly Operating Hours

- **Endpoint**: `PUT /api/v1/admin/establishment/operating-hours`
- **Access**: Authenticated `ROLE_ADMIN` (scoped strictly to caller's `establishmentId`)
- **Request Body** (must include all 7 unique weekdays `MONDAY`..`SUNDAY`):

```json
{
  "days": [
    { "dayOfWeek": "MONDAY", "open": true, "openTime": "08:00", "closeTime": "16:00" },
    { "dayOfWeek": "TUESDAY", "open": true, "openTime": "08:00", "closeTime": "16:00" },
    { "dayOfWeek": "WEDNESDAY", "open": true, "openTime": "08:00", "closeTime": "16:00" },
    { "dayOfWeek": "THURSDAY", "open": true, "openTime": "08:00", "closeTime": "16:00" },
    { "dayOfWeek": "FRIDAY", "open": true, "openTime": "08:00", "closeTime": "15:30" },
    { "dayOfWeek": "SATURDAY", "open": false, "openTime": null, "closeTime": null },
    { "dayOfWeek": "SUNDAY", "open": false, "openTime": null, "closeTime": null }
  ]
}
```

- **Success Response (`200 OK`)**: Returns the updated `OperatingHoursDto` (same shape as `GET`, with recalculated `openNow`).
- **Validation & Error Responses**:
  - `400 Bad Request` (`VALIDATION_ERROR`):
    - Missing/duplicate weekdays or wrong count (`!= 7`): `"Debes configurar los 7 días de la semana."`
    - Day marked `open: true` with missing `openTime` or `closeTime`: `"Indica horario de apertura y cierre para cada día abierto."`
    - Day marked `open: true` with `closeTime <= openTime`: `"El horario de cierre debe ser posterior al horario de apertura."` (keyed by day in `fieldErrors`, e.g. `days.MONDAY`).
  - `401 Unauthorized` (`UNAUTHORIZED`) / `403 Forbidden` (`FORBIDDEN`): Unauthenticated, suspended, or non-`ADMIN` role.

---

## 2. Staff Roster, Onboarding & Role Management (`Administrador 3.1.1`, `3.1.2`)

### 2.1 List Active Establishment Staff

- **Endpoint**: `GET /api/v1/admin/staff`
- **Access**: Authenticated `ROLE_ADMIN` (returns active, non-deleted staff of caller's `establishmentId` only)
- **Success Response (`200 OK`)**:

```json
[
  {
    "id": "b7b0e890-1234-4abc-9def-0123456789ab",
    "firstName": "Lucía",
    "lastName": "Fernández",
    "corporateEmail": "admin.dev@comedor.local",
    "contactEmail": "lucia.fernandez.personal@dev.local",
    "role": "ADMIN",
    "active": true,
    "createdAt": "2026-12-01T17:00:00Z"
  }
]
```

### 2.2 Onboard New Employee

- **Endpoint**: `POST /api/v1/admin/staff`
- **Access**: Authenticated `ROLE_ADMIN`
- **Request Body**:

```json
{
  "firstName": "Sofía",
  "lastName": "Martínez",
  "contactEmail": "  Sofia.Martinez@gmail.com ",
  "role": "CHEF"
}
```

- **Success Response (`201 Created`)**:

```json
{
  "staff": {
    "id": "e1d2c3b4-5678-4abc-9def-0123456789cd",
    "firstName": "Sofía",
    "lastName": "Martínez",
    "corporateEmail": "sofia.martinez@comedor-central.com",
    "contactEmail": "sofia.martinez@gmail.com",
    "role": "CHEF",
    "active": true,
    "createdAt": "2026-12-03T12:55:00Z"
  },
  "temporaryPassword": "K9mP4xQ2nR8v",
  "emailSent": true,
  "emailWarning": null
}
```

- **Resilient SMTP Failure Behavior (`201 Created`)**:
  - Account stays persisted, `temporaryPassword` is still returned once, `emailSent: false`, and `emailWarning: "La cuenta fue creada, pero no pudimos enviar el correo automático. Comparte las credenciales manualmente."`.
- **Error Responses**:
  - `400 Bad Request` (`VALIDATION_ERROR`):
    - Blank or `> 80` chars `firstName`: `"El nombre es obligatorio."` / `"El nombre no puede superar los 80 caracteres."`
    - Blank or `> 80` chars `lastName`: `"El apellido es obligatorio."` / `"El apellido no puede superar los 80 caracteres."`
    - Blank, malformed, or `> 254` chars `contactEmail`: `"Ingresa un correo personal válido."`
    - Invalid role or `DINER`: `"Selecciona un rol operativo válido (Administrador, Chef o Encargado de mostrador)."`
  - `409 Conflict` (`CONTACT_EMAIL_ALREADY_EXISTS`):
    - `"Ya existe un empleado registrado con ese correo personal."`
  - `401` / `403`: Non-`ADMIN` or invalid session.

### 2.3 Update Employee Role

- **Endpoint**: `PATCH /api/v1/admin/staff/{staffId}/role`
- **Access**: Authenticated `ROLE_ADMIN` (isolated to caller's `establishmentId`)
- **Request Body**:

```json
{
  "role": "COUNTER_MANAGER"
}
```

- **Success Response (`200 OK`)**: Returns updated `StaffMemberDto` (same shape as items in `GET /api/v1/admin/staff`).
- **Error Responses**:
  - `400 Bad Request` (`VALIDATION_ERROR`): Invalid or `DINER` role.
  - `404 Not Found` (`STAFF_NOT_FOUND`): `"No encontramos al empleado en este establecimiento."` (returned if `staffId` does not exist or belongs to another establishment, preserving tenant isolation).
  - `409 Conflict` (`LAST_ADMIN_REQUIRED`): `"No puedes dejar al establecimiento sin al menos un administrador activo."` (when demoting the sole active `ADMIN`, whether self or peer).

---

## 3. Existing Endpoints Dynamically Reflecting Schedule & Role Updates

- `GET /api/v1/establishments` & `PUT /api/v1/diner/active-establishment` (`EstablishmentSummaryDto`):
  - `open` boolean reflects live `EstablishmentScheduleService` evaluation.
  - `todayHours` (`DailyOperatingHoursDto | null`): today's local weekday schedule in `America/Argentina/Buenos_Aires`.
  - `operatingHours` (`DailyOperatingHoursDto[]`): ordered Monday–Sunday schedule list for the establishment.
- `GET /api/v1/diner/me` & `POST /api/v1/diner/auth/login`: `activeEstablishment` reflects live `open`, `todayHours`, and `operatingHours`.
- `POST /api/v1/staff/auth/login` & `GET /api/v1/staff/me`: `establishment.open` reflects live `EstablishmentScheduleService`; `role` reflects the database's latest `User.role` immediately on every call.
