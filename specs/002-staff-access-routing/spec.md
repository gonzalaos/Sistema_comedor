# Feature Specification: Staff Portal Authentication and Role-Based View Routing

**Feature Branch**: `spec-002-staff-access-routing`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "Feature: Staff Portal Authentication and Role-Based View Routing (Sprint 1 — Module 2), directly traced to Documentos/Cronograma.md (Sprint 1, Module 2: Acceso y ruteo de vistas del personal) and acceptance criteria in Documentos/Backlog_Chef.md (1.1.1, 1.3.1), Documentos/Backlog_Encargado.md (1.1.1, 1.3.1), and Documentos/Backlog_Administrador.md (1.1.1)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Administrator Sign-In and Admin Panel Redirection (Priority: P1)

An employee with an active Administrator account opens the Staff Portal sign-in screen (`/staff/login`), enters their email and password, and submits the form. Upon verifying the credentials, role, active account status, and enabled assigned establishment, the system starts an authenticated working session carrying the user's role and establishment context and automatically redirects the administrator to the administration landing view (`/admin`). Invalid credentials, non-administrator attempts to access `/admin`, suspended accounts, or disabled establishments are denied without starting a session.

**Why this priority**: The Administrator role is the root operational role for the establishment (responsible for upcoming configuration and staff management in Module 3) and directly satisfies `Administrador 1.1.1` as an independently testable vertical slice.

**Independent Test**: Can be fully tested by submitting valid active Administrator credentials, invalid credentials, non-Administrator credentials, suspended Administrator credentials, and an Administrator assigned to a disabled establishment on `/staff/login`, then verifying `/admin` landing context, sign-out, and unauthorized route denial.

**Acceptance Scenarios**:

1. **Given** an active Administrator account assigned to an enabled establishment, **When** the administrator enters valid email and password on `/staff/login` and submits, **Then** the system starts an authenticated session bound to the Administrator role and assigned establishment and redirects automatically to `/admin`.
2. **Given** an authenticated Administrator on `/admin`, **When** the view renders, **Then** it displays the administrator's identity, the Spanish role label (`"Administrador"`), the assigned establishment name, a `"Cerrar sesión"` action, and a clear Spanish placeholder for upcoming administration modules.
3. **Given** invalid credentials, a suspended or deactivated Administrator account, or an Administrator whose assigned establishment is disabled or missing, **When** the user submits sign-in on `/staff/login`, **Then** the system denies access, creates no session, and displays the single uniform Spanish error `"Credenciales inválidas."`.

---

### User Story 2 - Chef Sign-In and Kitchen View Routing (Priority: P1)

An employee with an active Chef account signs in through the Staff Portal (`/staff/login`) to access kitchen operations for their assigned establishment. Upon authentication, the system automatically redirects the chef to the kitchen landing view (`/kitchen`). Any manual attempt by an authenticated chef to navigate to administration (`/admin`), counter dispatch (`/counter`), or Diner views (`/`, `/establishments`) is blocked and redirected back to `/kitchen`, and any unauthorized request to non-kitchen resources is denied on the server.

**Why this priority**: Kitchen execution is central to meal preparation, and verifying both automatic `/kitchen` landing (`Chef 1.1.1`) and cross-role route blocking (`Chef 1.3.1`) proves multi-role isolation.

**Independent Test**: Can be fully tested by signing in with an active Chef account, verifying automatic redirection to `/kitchen` with role (`"Chef"`) and establishment context, attempting manual navigation to `/admin`, `/counter`, `/`, and `/establishments`, and verifying server-side denial for other roles' actions.

**Acceptance Scenarios**:

1. **Given** an active Chef account assigned to an enabled establishment, **When** the chef submits valid credentials on `/staff/login`, **Then** the system starts an authenticated working session and redirects automatically to `/kitchen`, displaying the chef's identity, `"Chef"` role label, assigned establishment name, `"Cerrar sesión"` action, and a Spanish kitchen placeholder.
2. **Given** an authenticated Chef with an active session, **When** the chef manually navigates to `/admin` or `/counter` (or to Diner views `/` or `/establishments`), **Then** the system blocks access to that view and redirects the chef back to `/kitchen`.
3. **Given** invalid credentials, a suspended/deactivated Chef account, or a Chef whose assigned establishment is disabled or missing, **When** sign-in is attempted on `/staff/login`, **Then** the system blocks access and displays `"Credenciales inválidas."`.

---

### User Story 3 - Counter Manager Sign-In and Dispatch View Routing (Priority: P1)

An employee with an active Counter Manager account signs in through the Staff Portal (`/staff/login`) to manage order pickup for their assigned establishment. Upon authentication, the system automatically redirects the counter manager to the counter dispatch landing view (`/counter`). Manual navigation attempts to `/kitchen`, `/admin`, or Diner views (`/`, `/establishments`) are restricted and redirected back to `/counter`, and unauthorized server requests are denied.

**Why this priority**: Completes the three operational staff roles required by Sprint 1 Module 2 (`Encargado 1.1.1` and `Encargado 1.3.1`) and verifies strict 1:1 routing across all three staff views.

**Independent Test**: Can be fully tested by signing in with an active Counter Manager account, verifying automatic redirection to `/counter` with role (`"Encargado de mostrador"`) and establishment context, and confirming that manual navigation to `/kitchen`, `/admin`, `/`, or `/establishments` redirects back to `/counter`.

**Acceptance Scenarios**:

1. **Given** an active Counter Manager account assigned to an enabled establishment, **When** the counter manager submits valid credentials on `/staff/login`, **Then** the system authenticates the session and redirects automatically to `/counter`, displaying the employee's identity, `"Encargado de mostrador"` role label, assigned establishment name, `"Cerrar sesión"` action, and a Spanish dispatch placeholder.
2. **Given** an authenticated Counter Manager with an active session, **When** the user navigates manually by URL to `/kitchen`, `/admin`, `/`, or `/establishments`, **Then** the system restricts access and redirects back to `/counter`.
3. **Given** invalid credentials, a suspended/deactivated Counter Manager account, or a disabled/missing assigned establishment, **When** sign-in is attempted on `/staff/login`, **Then** the system denies sign-in and displays `"Credenciales inválidas."`.

---

### User Story 4 - Dual Portal Isolation, Session Lifecycle & Sign-Out (Priority: P2)

Visitors and authenticated users across both portals experience strict separation between the Diner Portal (`/login`, `/register`, `/establishments`, `/`) and the Staff Portal (`/staff/login`, `/admin`, `/kitchen`, `/counter`). There is no public staff registration. Diner accounts are rejected on `/staff/login` just as Staff accounts are rejected on `/login`. Already-authenticated users visiting any login or registration screen are automatically routed to their authorized home view. Mid-session suspension or establishment deactivation terminates the staff session on the next protected request, and explicit sign-out from any staff view returns the employee to `/staff/login`.

**Why this priority**: Protects tenant and portal boundaries across the application while ensuring clean session recovery, reload persistence, and non-looping client navigation.

**Independent Test**: Can be fully tested by attempting cross-portal logins (`DINER` on `/staff/login`), verifying redirect behavior for already-authenticated users visiting `/staff/login` and `/login`, testing unauthenticated access to `/admin`/`/kitchen`/`/counter`, suspending an employee or disabling their establishment mid-session, reloading an active staff session, and clicking `"Cerrar sesión"`.

**Acceptance Scenarios**:

1. **Given** an active Diner account, **When** the diner attempts to sign in through `/staff/login`, **Then** the system denies access and displays the uniform Spanish error `"Credenciales inválidas."` without starting a session or triggering an expired-session notice.
2. **Given** an unauthenticated visitor or expired staff session, **When** the visitor attempts to open `/admin`, `/kitchen`, or `/counter`, **Then** the system redirects them to `/staff/login` (and shows `"Tu sesión expiró. Inicia sesión nuevamente."` when caused by an expired or revoked session).
3. **Given** an already-authenticated Staff user (or Diner), **When** they visit `/staff/login`, `/login`, or `/register`, **Then** the system redirects them automatically to their role-authorized home view (`/admin`, `/kitchen`, `/counter`, or `/` / `/establishments`).
4. **Given** an authenticated Staff user whose account is suspended/deactivated or whose assigned establishment is disabled mid-session, **When** a subsequent protected request is made (such as a page reload or action), **Then** the system denies the request, clears the local session, and redirects to `/staff/login` with `"Tu sesión expiró. Inicia sesión nuevamente."`.
5. **Given** an authenticated Staff user on `/admin`, `/kitchen`, or `/counter`, **When** the user activates `"Cerrar sesión"`, **Then** the system terminates the session and redirects to `/staff/login`.

---

### Edge Cases

- **Client-side login validation and email normalization:** On `/staff/login`, malformed email syntax or an empty password MUST display inline Spanish validation errors without applying registration password-complexity rules to login attempts; submitted emails MUST be trimmed and lowercased before authentication while passwords are checked verbatim.
- **Password visibility toggle:** The `/staff/login` password field MUST provide an accessible show/hide toggle that does not accidentally submit the form.
- **No public staff self-registration:** Navigating to `/staff/register` or looking for a staff sign-up flow MUST NOT allow creating staff accounts; staff routes only expose sign-in (`/staff/login`) and protected role views.
- **Cross-portal link safety:** If Diner `/login` provides an optional subtle link to `/staff/login` (and/or `/staff/login` provides one back to `/login`), navigating between the two unauthenticated sign-in pages MUST clear any prior unrelated form error banners.
- **Staff account without assigned establishment or with disabled establishment:** A staff account missing an assigned establishment or linked to a platform-disabled establishment MUST NOT be allowed to sign in or continue an active session.
- **Direct URL access by Diner to Staff routes (and vice versa):** An authenticated Diner opening `/admin`, `/kitchen`, or `/counter` MUST be redirected back to their Diner home (or establishment selection if none is set); an authenticated Staff user opening `/` or `/establishments` MUST be redirected back to their role's staff view (`/admin`, `/kitchen`, or `/counter`).
- **Temporary server or network outage during staff sign-in:** When sign-in fails due to temporary unavailability rather than invalid credentials, `/staff/login` MUST preserve the entered email, clear no user context unnecessarily, and display a clear Spanish error message allowing retry.
- **Operational visual calmness:** Staff landing shells (`/admin`, `/kitchen`, `/counter`) MUST use a clean, high-readability operational light aesthetic with zero perpetual distracting animations and zero emojis.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a dedicated Staff Portal sign-in view at `/staff/login` that authenticates employees via email and password and MUST NOT provide any public staff self-registration capability.
- **FR-002**: System MUST normalize submitted staff emails (trimming leading/trailing whitespace and converting to lowercase) before lookup and validate malformed email format or empty password on both client and server with inline Spanish messages, without imposing password-complexity rules on sign-in.
- **FR-003**: System MUST provide a show/hide password visibility toggle on `/staff/login` and preserve the entered email address if a temporary server or network error occurs.
- **FR-004**: System MUST require every staff account (`Administrador`, `Chef`, `Encargado de mostrador`) to be active (not suspended or soft-deleted) and assigned to a single platform-enabled establishment before authenticating or maintaining a session.
- **FR-005**: System MUST reject unknown emails, incorrect passwords, suspended or deactivated staff accounts, staff accounts with a disabled or missing establishment, and Diner accounts attempting to sign in on `/staff/login` with the single uniform Spanish error `"Credenciales inválidas."`, without triggering any expired-session notice.
- **FR-006**: Upon valid authentication on `/staff/login`, the system MUST start a stateless working session carrying the staff member's identity, role, and assigned establishment context, and automatically redirect the user to their exclusive home view: `/admin` for Administrator, `/kitchen` for Chef, and `/counter` for Counter Manager.
- **FR-007**: System MUST enforce strict 1:1 role-based access control on both client views and server endpoints: only Administrator may access `/admin` and admin-scoped resources, only Chef may access `/kitchen` and kitchen-scoped resources, only Counter Manager may access `/counter` and counter-scoped resources, and Diner accounts MUST be denied access to all staff views and resources.
- **FR-008**: When an authenticated user (Staff or Diner) attempts to navigate to a protected view outside their authorized role or portal—or visits `/staff/login`, `/login`, or `/register` while already authenticated—the system MUST automatically redirect them to their own role-authorized home view (`/admin`, `/kitchen`, `/counter`, or `/` / `/establishments`) without redirect loops.
- **FR-009**: When an authenticated user sends a request to a server resource belonging to a different role or portal, or violating establishment isolation, the server MUST authoritatively deny the request.
- **FR-010**: System MUST validate active staff account status and assigned establishment enabled status on protected session verification and protected requests; if a staff account is suspended/deactivated or its assigned establishment is disabled mid-session, the system MUST terminate the session and redirect to `/staff/login` with the Spanish notice `"Tu sesión expiró. Inicia sesión nuevamente."`.
- **FR-011**: System MUST redirect unauthenticated visits to `/admin`, `/kitchen`, or `/counter` to `/staff/login` (preserving the expired-session notice when caused by an expired or revoked session).
- **FR-012**: System MUST preserve an authenticated staff member's session and establishment context across browser page reloads and redirect to `/staff/login` if the reloaded session is invalid or expired.
- **FR-013**: System MUST provide minimal protected landing views at `/admin`, `/kitchen`, and `/counter` displaying the authenticated employee's email, Spanish role label (`"Administrador"`, `"Chef"`, `"Encargado de mostrador"`), assigned establishment name, an explicit `"Cerrar sesión"` action, and a Spanish placeholder for upcoming operational modules (without implementing Module 3 or later operational workflows).
- **FR-014**: Activating `"Cerrar sesión"` from `/admin`, `/kitchen`, or `/counter` MUST end the local working session and redirect to `/staff/login`.
- **FR-015**: All Staff Portal interfaces (`/staff/login`, `/admin`, `/kitchen`, `/counter`) MUST use a clean, high-readability operational light aesthetic with standardized icons, zero emojis, full loading/error/active interactive states, and responsive layout, with zero perpetual distracting animations on operational views.
- **FR-016**: All user-facing UI labels, role names, placeholders, validation messages, notices, and error feedback MUST be presented in Spanish.

### Key Entities *(include if feature involves data)*

- **Staff Account**: Represents an employee user (`Administrador`, `Chef`, or `Encargado de mostrador`) with a globally unique normalized email, securely stored credentials, active/suspended status, soft-deletion marker, and a mandatory reference to one assigned establishment.
- **Establishment**: Represents a dining venue registered in the platform with a unique identifier, display name, and platform enabled/disabled status; an establishment must remain enabled for its assigned staff to authenticate and operate.
- **Staff Session**: Represents the authenticated working context of a signed-in employee, encapsulating user identity, authorized role, and assigned establishment context for view routing and multi-establishment isolation.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Active staff members of all three roles (`Administrador`, `Chef`, `Encargado de mostrador`) can sign in via `/staff/login` and land on their respective authorized view (`/admin`, `/kitchen`, `/counter`) in under 15 seconds under normal connectivity.
- **SC-002**: 100% of invalid staff sign-in attempts—including wrong passwords, unknown emails, suspended/deactivated accounts, disabled/unassigned establishments, and Diner accounts—are blocked with zero session creation and display the exact uniform Spanish message `"Credenciales inválidas."`.
- **SC-003**: 100% of cross-role and cross-portal navigation attempts (across `/admin`, `/kitchen`, `/counter`, `/`, `/establishments`, `/login`, `/register`, and `/staff/login`) are redirected client-side to the user's authorized home route with zero redirect loops, and 100% of cross-role server requests are denied.
- **SC-004**: 100% of active staff sessions survive a browser reload while the account and assigned establishment remain enabled, and 100% of mid-session account suspensions or establishment deactivations block subsequent protected activity and redirect to `/staff/login` with `"Tu sesión expiró. Inicia sesión nuevamente."`.
- **SC-005**: 100% of Staff Portal screens pass visual governance and accessibility checks with zero emojis, Spanish-only user copy, and zero perpetual distracting animations.

## Assumptions

- Staff account provisioning, role editing, and suspension UI flows (`Administrador 3.1.1`, `3.1.2`, `3.1.3`) are out of scope for this module and belong to Sprint 1 Module 3 (`3.1.1`/`3.1.2`) and Sprint 5 (`3.1.3`); for local development and automated verification, initial staff accounts assigned to an enabled establishment will be seeded or provisioned in test fixtures.
- Password recovery via email (`Chef 1.2.1`, `Encargado 1.2.1`, `Administrador 1.2.1`) is out of scope for this module and scheduled for Sprint 5 per `Documentos/Cronograma.md`.
- Detailed operational modules inside `/admin`, `/kitchen`, and `/counter` (horarios, gestión de personal, inventario, recetas, cocina en tiempo real, entrega en mostrador) belong to Sprint 1 Module 3 and Sprints 2–4; this feature delivers verified protected landing shells only.
- Existing Diner Portal behavior established in Feature 001 (`spec-001-diner-access-establishment`) remains unchanged, except for generalizing shared client route guards so authenticated Staff and Diners never enter redirect loops across portals.
- No login rate-limiting or temporary account lockout is introduced in this iteration, consistent with Feature 001 assumptions.
