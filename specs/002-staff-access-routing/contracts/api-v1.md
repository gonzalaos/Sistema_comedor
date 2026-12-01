# API Contracts v1: Staff Portal Authentication & Role-Based Routing

**Feature**: `002-staff-access-routing`
**Base Path**: `/api/v1`
**Authentication**: `Authorization: Bearer <jwt>` (stateless HS256 JWT; `24h` TTL; carries `sub`, `email`, `role`, and `establishmentId` claims)
**Error Language**: All user-facing `message` and `fieldErrors` values MUST be in Spanish.

## Standard Error Format

Consistent with Feature 001 (`ApiErrorResponse`):

```json
{
  "code": "UNAUTHORIZED",
  "message": "Credenciales inválidas.",
  "timestamp": "2026-12-01T17:00:00Z"
}
```

### Canonical Staff Login Validation Messages (`400 VALIDATION_ERROR`)

| Field | Condition | Canonical Spanish Message |
| :--- | :--- | :--- |
| `email` | Blank / missing | `"El correo electrónico es obligatorio."` |
| `email` | Invalid syntax or `> 254` chars | `"Ingresa un correo electrónico válido."` |
| `password` | Blank / missing | `"La contraseña es obligatoria."` |

*(No password-complexity rules are enforced on login requests.)*

---

## 1. Staff Sign-In (`Chef 1.1.1`, `Encargado 1.1.1`, `Administrador 1.1.1`)

- **Endpoint**: `POST /api/v1/staff/auth/login`
- **Access**: Public (unauthenticated)
- **Request Body**:

```json
{
  "email": "  Chef.Dev@Comedor.local ",
  "password": "DevPass2026"
}
```

- **Success Response (`200 OK`)**:

```json
{
  "accessToken": "<jwt>",
  "tokenType": "Bearer",
  "expiresAt": "2026-12-02T17:00:00Z",
  "staff": {
    "id": "b7b0e890-1234-4abc-9def-0123456789ab",
    "email": "chef.dev@comedor.local",
    "role": "CHEF",
    "establishment": {
      "id": "a1b2c3d4-0000-4000-8000-000000000001",
      "name": "Comedor Central",
      "open": true
    }
  }
}
```

- **Error Responses**:
  - `400 Bad Request` (`VALIDATION_ERROR`): missing/malformed `email` or blank `password` with Spanish `fieldErrors`.
  - `401 Unauthorized` (`UNAUTHORIZED`): `"Credenciales inválidas."` — returned identically for unknown email, wrong password, `users.active = false`, `users.deleted_at != null`, `establishment_id IS NULL`, assigned `establishments.enabled = false`, or `DINER` role.

---

## 2. Current Staff Profile (`FR-010`, `FR-012`)

- **Endpoint**: `GET /api/v1/staff/me`
- **Access**: Authenticated Staff only (`ROLE_ADMIN`, `ROLE_CHEF`, `ROLE_COUNTER_MANAGER`)
- **Success Response (`200 OK`)**:

```json
{
  "id": "b7b0e890-1234-4abc-9def-0123456789ab",
  "email": "chef.dev@comedor.local",
  "role": "CHEF",
  "establishment": {
    "id": "a1b2c3d4-0000-4000-8000-000000000001",
    "name": "Comedor Central",
    "open": true
  }
}
```

- **Error Responses**:
  - `401 Unauthorized` (`UNAUTHORIZED`): missing/invalid/expired token, suspended/deleted user, or disabled assigned establishment.
  - `403 Forbidden` (`FORBIDDEN`): `"No tienes permisos para acceder a este recurso."` when accessed with a `DINER` token.

---

## 3. Role-Exclusive Staff Context Endpoints (`Chef 1.3.1`, `Encargado 1.3.1`, `Administrador 1.1.1`)

- **Endpoints**:
  - `GET /api/v1/admin/context` — requires `ROLE_ADMIN`
  - `GET /api/v1/kitchen/context` — requires `ROLE_CHEF`
  - `GET /api/v1/counter/context` — requires `ROLE_COUNTER_MANAGER`
- **Success Response (`200 OK`)**: Returns the same `StaffProfileDto` JSON shape as `GET /api/v1/staff/me`, confirming server-side role authorization and active establishment context.
- **Error Responses**:
  - `401 Unauthorized` (`UNAUTHORIZED`): unauthenticated, expired, suspended user, or disabled establishment.
  - `403 Forbidden` (`FORBIDDEN`): `"No tienes permisos para acceder a este recurso."` when accessed by any other role (including another Staff role or `DINER`).
