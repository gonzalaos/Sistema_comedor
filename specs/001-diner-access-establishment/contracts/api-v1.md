# API Contracts v1: Diner Access and Establishment Selection

**Feature**: `001-diner-access-establishment`
**Base Path**: `/api/v1`
**Authentication**: `Authorization: Bearer <jwt>` (stateless HS256 JWT;
default TTL `24 hours` / `86400s`, configurable via `application.yml`)
**Error Language**: All user-facing `message` and `fieldErrors` values MUST be
in Spanish.

## Standard Error Format

All `4xx` / `5xx` API responses return a deterministic JSON payload:

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Por favor revisa los datos ingresados.",
  "fieldErrors": {
    "email": "Ingresa un correo electrónico válido.",
    "password": "La contraseña debe tener al menos 8 caracteres, una letra y un número."
  },
  "timestamp": "2026-11-29T18:30:00Z"
}
```

- `fieldErrors` is included for field-level validation failures (`400`) and
  omitted or `{}` for generic auth/business errors.
- Unexpected server errors (`500 INTERNAL_ERROR`) return
  `"No pudimos completar la solicitud. Intenta nuevamente."` without internal
  stack traces or implementation details.

### Canonical Registration Validation Messages (Client & Server)

<!-- markdownlint-disable MD013 -->

| Field | Condition | Canonical Spanish Message |
| :--- | :--- | :--- |
| `email` | Blank / missing | `"El correo electrónico es obligatorio."` |
| `email` | Invalid syntax or `> 254` chars | `"Ingresa un correo electrónico válido."` |
| `email` | Already registered (`409`) | `"Este correo electrónico ya está registrado."` |
| `password` | Blank / missing | `"La contraseña es obligatoria."` |
| `password` | `< 8` chars, missing letter, or missing digit | `"La contraseña debe tener al menos 8 caracteres, una letra y un número."` |
| `password` | Exceeds BCrypt input limit (`> 72` UTF-8 bytes) | `"La contraseña no puede superar los 72 caracteres."` |
| `confirmPassword` | Blank / missing | `"Confirma tu contraseña."` |
| `confirmPassword` | Does not match `password` | `"Las contraseñas no coinciden."` |

<!-- markdownlint-enable MD013 -->

---

## 1. Diner Registration (`1.1.1`)

- **Endpoint**: `POST /api/v1/diner/auth/register`
- **Access**: Public (unauthenticated)
- **Request Body**:

```json
{
  "email": "Maria.Lopez@Mail.com",
  "password": "Comida2026",
  "confirmPassword": "Comida2026"
}
```

- **Server Rules**:
  - Trim and lowercase `email`; validate syntax and max 254 chars.
  - Validate `password` verbatim without trimming (internal spaces allowed):
    8..72 UTF-8 bytes, `>= 1` letter, `>= 1` digit, and exact equality with
    `confirmPassword`.
  - Reject with `409 Conflict` if normalized email exists under any role (also
    catch concurrent `uk_users_email` unique-constraint collisions and map them
    to `409 EMAIL_ALREADY_EXISTS`, never `500`).
  - Persist `DINER` user (`active = true`, `activeEstablishment = null`) and
    issue JWT immediately.
- **Success Response (`201 Created`)**:

```json
{
  "accessToken": "<jwt>",
  "tokenType": "Bearer",
  "expiresAt": "2026-11-30T18:30:00Z",
  "diner": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "maria.lopez@mail.com",
    "role": "DINER",
    "activeEstablishment": null,
    "staleEstablishmentCleared": false
  }
}
```

- **Error Responses**:
  - `400 Bad Request` (`VALIDATION_ERROR`): per-field Spanish messages in
    `fieldErrors` (`email`, `password`, `confirmPassword`).
  - `409 Conflict` (`EMAIL_ALREADY_EXISTS`): `"Este correo electrónico ya está
    registrado."`

---

## 2. Diner Sign-In (`1.2.1`)

- **Endpoint**: `POST /api/v1/diner/auth/login`
- **Access**: Public (unauthenticated)
- **Request Body**:

```json
{
  "email": "DINER@mail.com",
  "password": "Comida2026"
}
```

- **Server Rules**:
  - Trim and lowercase `email`.
  - Validate credentials against `password_hash`, verify `role == DINER`,
    `active == true`, and `deleted_at == null`.
  - If any check fails (unknown email, wrong password, inactive account, or
    Staff role `CHEF`/`COUNTER_MANAGER`/`ADMIN`), return identical `401`.
  - If `active_establishment_id` is set on the user, verify `enabled == true`;
    if `enabled == false`, clear `active_establishment_id` in DB and set
    `staleEstablishmentCleared: true`.
- **Success Response (`200 OK`)**:

```json
{
  "accessToken": "<jwt>",
  "tokenType": "Bearer",
  "expiresAt": "2026-11-30T18:30:00Z",
  "diner": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "diner@mail.com",
    "role": "DINER",
    "activeEstablishment": {
      "id": "11111111-1111-1111-1111-111111111111",
      "name": "Comedor Central",
      "open": true
    },
    "staleEstablishmentCleared": false
  }
}
```

- **Error Responses**:
  - `400 Bad Request` (`VALIDATION_ERROR`): blank/malformed `email` or blank
    `password` only (never enforce registration password complexity rules on
    sign-in).
  - `401 Unauthorized` (`INVALID_CREDENTIALS`): `"Credenciales inválidas."`
    (uniform across wrong password, unknown email, inactive diner, and staff
    accounts; public login `401` responses MUST NEVER trigger client
    expired-session notices).

---

## 3. Current Diner Session (`FR-014`, `FR-015`, `FR-018`)

- **Endpoint**: `GET /api/v1/diner/me`
- **Access**: Authenticated `DINER` (`401` if missing/expired/invalid token or
  inactive/suspended account; `403` if valid JWT holds a non-`DINER` role)
- **Success Response (`200 OK`)**:

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "email": "diner@mail.com",
  "role": "DINER",
  "activeEstablishment": {
    "id": "11111111-1111-1111-1111-111111111111",
    "name": "Comedor Central",
    "open": true
  },
  "staleEstablishmentCleared": false
}
```

- **Deactivated Establishment Recovery**:
  - When stored `active_establishment_id` belongs to a venue with
    `enabled = false`, clears `active_establishment_id` in DB and returns
    `"activeEstablishment": null` and `"staleEstablishmentCleared": true`.

---

## 4. List & Search Enabled Establishments (`1.5.1`)

- **Endpoint**: `GET /api/v1/establishments`
- **Query Params**: `?q=<optional-search-term>`
- **Access**: Authenticated `DINER` (`401` if missing/expired/invalid token or
  inactive/suspended account; `403` if valid JWT holds a non-`DINER` role)
- **Server Rules**:
  - Filter strictly `enabled = true` (includes both `open = true` and
    `open = false`).
  - If `q` is present and non-blank after trimming, normalize `q` with NFD
    diacritic folding + lowercase and match substrings against
    `normalized_name`.
  - Order results deterministically by `name` ascending.
- **Success Response (`200 OK`)**:

```json
[
  {
    "id": "11111111-1111-1111-1111-111111111111",
    "name": "Comedor Central",
    "open": true
  },
  {
    "id": "22222222-2222-2222-2222-222222222222",
    "name": "Comedor Norte",
    "open": false
  }
]
```

---

## 5. Select Active Establishment (`1.5.1`, `FR-013`, `FR-014`)

- **Endpoint**: `PUT /api/v1/diner/active-establishment`
- **Access**: Authenticated `DINER` (`401` if missing/expired/invalid token or
  inactive/suspended account; `403` if valid JWT holds a non-`DINER` role)
- **Request Body**:

```json
{
  "establishmentId": "22222222-2222-2222-2222-222222222222"
}
```

- **Server Rules**:
  - Validate `establishmentId` is a valid non-null UUID.
  - Look up establishment where `id = establishmentId` AND `enabled = true`.
  - Allow selection regardless of whether `open` is `true` or `false`.
  - Reject with `404 Not Found` (`ESTABLISHMENT_UNAVAILABLE`) if not found or
    `enabled = false`.
  - Persist `active_establishment_id` on the authenticated diner's `users` row
    within a single transaction; repeating the call with the already-selected
    `establishmentId` MUST be idempotent and return `200 OK`.
- **Success Response (`200 OK`)**:

```json
{
  "id": "22222222-2222-2222-2222-222222222222",
  "name": "Comedor Norte",
  "open": false
}
```

- **Error Responses**:
  - `400 Bad Request` (`VALIDATION_ERROR`): missing or invalid UUID format.
  - `401 Unauthorized`: missing/expired/invalid JWT or inactive account.
  - `403 Forbidden`: valid JWT belonging to a non-`DINER` role.
  - `404 Not Found` (`ESTABLISHMENT_UNAVAILABLE`): `"El establecimiento
    seleccionado no está disponible."`

---

## 6. Clear Active Establishment (`FR-017`)

- **Endpoint**: `DELETE /api/v1/diner/active-establishment`
- **Access**: Authenticated `DINER` (`401` if missing/expired/invalid token or
  inactive/suspended account; `403` if valid JWT holds a non-`DINER` role)
- **Server Rules**:
  - Atomically set `users.active_establishment_id = NULL` for the authenticated
    diner within a single transaction.
  - Operation MUST be idempotent: calling it when `active_establishment_id` is
    already `NULL` still succeeds with `204 No Content`.
- **Success Response**: `204 No Content` (empty body).
- **Error Responses**:
  - `401 Unauthorized`: missing/expired/invalid JWT or inactive account.
  - `403 Forbidden`: valid JWT belonging to a non-`DINER` role.
