# Feature Specification: Admin Staff Management and Establishment Operating Hours

**Feature Branch**: `spec-003-admin-staff-hours`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "Admin Staff Management and Establishment Operating Hours (Sprint 1 — Module 3), directly traced to Documentos/Cronograma.md (Sprint 1, Module 3: Gestión de personal y configuración operativa) and acceptance criteria in Documentos/Backlog_Administrador.md (2.1.1, 3.1.1, 3.1.2)."

## Clarifications

### Session 2026-12-03

- Q: Should the establishment's timezone in the operating-hours view be editable by the Administrator or fixed to a single default regional timezone? → A: Fixed regional default timezone (`America/Argentina/Buenos_Aires`), not editable in the `/admin` UI.
- Q: How should pre-existing or seeded establishments behave before an Administrator explicitly configures their weekly operating hours? → A: Preserve current open/closed state: previously open establishments start open 24/7 across all 7 days, and previously closed establishments start closed across all 7 days until an Administrator saves custom hours.
- Q: When an employee's first or last name has multiple words, how should the generated corporate login email local part be formatted? → A: First normalized word of first name plus first normalized word of last name (`maria.perez@<slug>.com`).
- Q: When automatic email delivery fails while onboarding a new employee, should the system only log the failure and warn the Administrator alongside the one-time on-screen credentials, or also queue the email for persistent background retries? → A: Log the failure, keep the account persisted, and warn the Administrator alongside the one-time credential display (no persistent retry queue in Sprint 1).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Configure Establishment Operating Days and Hours (Priority: P1)

An authenticated Administrator accesses the administration portal (`/admin`) to define the weekly operating days and hours (Monday through Sunday) for their assigned establishment. Each day of the week can be toggled open or closed, and open days require a valid opening time strictly earlier than the closing time, evaluated against the establishment's configured timezone. Saving a valid weekly schedule persists the configuration and dynamically drives the establishment's live open or closed status across Diner and Staff views while respecting whether the establishment is enabled on the platform. Attempting to save an open day whose closing time is earlier than or equal to its opening time is rejected with a clear Spanish validation error.

**Why this priority**: Defining operating hours (`Administrador 2.1.1`) establishes when diners can see an establishment as open and place future orders, and completes the establishment configuration foundation for upcoming sprints.

**Independent Test**: Can be fully tested by signing in as an Administrator, viewing the default or current Monday–Sunday schedule, toggling days open/closed, attempting to save an invalid range (closing time equal to or before opening time), saving a valid schedule, and verifying that the establishment's live open/closed indicator reflects the current day and time in the establishment's timezone while isolating other establishments.

**Acceptance Scenarios**:

1. **Given** an authenticated Administrator managing their assigned enabled establishment, **When** they configure valid open/closed days across Monday–Sunday with opening time strictly before closing time for every open day and save, **Then** the system persists the weekly schedule, confirms the update in Spanish, and applies the schedule to determine the establishment's live open/closed status.
2. **Given** an Administrator editing the establishment's operating hours, **When** they attempt to save any open day with a closing time earlier than or equal to the opening time (or missing either time on an open day), **Then** the system rejects the save without overwriting existing hours and displays a clear Spanish validation error identifying the invalid range.
3. **Given** an establishment with a persisted weekly schedule, **When** the current day and time fall inside an open day's range (opening time inclusive, closing time exclusive) and the establishment is enabled, **Then** the establishment is reported as open (`"Abierto"`); **When** the current day is marked closed or the current time falls outside the configured range, **Then** the establishment is reported as closed (`"Cerrado"`).
4. **Given** an Administrator of Establishment A, **When** they inspect or update operating hours, **Then** only Establishment A's schedule is visible and modifiable; Establishment B's schedule cannot be viewed or altered.

---

### User Story 2 - Onboard New Staff Accounts with Generated Corporate Credentials (Priority: P1)

An authenticated Administrator opens staff management inside `/admin` to create new active employee accounts for their assigned establishment. The Administrator enters the employee's first name (`nombre`), last name (`apellido`), personal contact email (`email personal`), and initial operational role (`Chef`, `Encargado de mostrador`, or `Administrador`; never `Comensal`). The system keeps the employee's personal contact email completely separate from their staff login credential so the same person remains free to register their personal email in the Diner Portal. Upon validation, the system creates the active account linked to the Administrator's establishment, generates a unique corporate login email (`nombre.apellido@<slug-comedor>.com`, adding a numeric suffix when homonyms occur) and a secure random temporary password, sends both credentials to the employee's personal contact email, and displays the generated corporate email and temporary password once to the Administrator upon creation.

**Why this priority**: Administrators must be able to provision Chefs, Counter Managers, and peer Administrators (`Administrador 3.1.1`) without blocking employees from using the Diner Portal with their personal email addresses.

**Independent Test**: Can be fully tested by creating new employees across all three staff roles, creating homonym employees to verify numeric suffix collision handling (`nombre.apellido2@...`), attempting duplicate personal contact email creation, verifying that the personal email can still register separately as a Diner, verifying credential notification dispatch (including resilient account creation if email dispatch fails), and confirming the generated credentials appear once to the Administrator and allow sign-in on `/staff/login`.

**Acceptance Scenarios**:

1. **Given** an authenticated Administrator in staff management, **When** they enter a valid first name, last name, unregistered personal contact email, and initial role (`Chef`, `Encargado de mostrador`, or `Administrador`) and confirm creation, **Then** the system creates an active staff account assigned to the Administrator's establishment, generates a unique corporate login email (`nombre.apellido@<slug-comedor>.com`) and a secure random temporary password, dispatches both credentials to the personal contact email, and displays the generated corporate email and temporary password once to the Administrator.
2. **Given** an Administrator creates a staff account with the same first and last name as an existing account in that establishment (or generating an already-taken corporate login email), **When** creation is confirmed, **Then** the system automatically resolves the collision by appending an incrementing numeric suffix (`2`, `3`, etc.) to the local part of the generated corporate login email so the new account receives a unique login email.
3. **Given** an employee already onboarded with a personal contact email (e.g., `ana.lopez@personal.com`) and a generated corporate login email, **When** that person registers in the Diner Portal using their personal email (`ana.lopez@personal.com`), **Then** Diner registration succeeds without conflicting with their staff account.
4. **Given** another staff account already uses the entered personal contact email (matching case-insensitively after trimming whitespace), **When** the Administrator attempts to create a new staff account with that personal email, **Then** the system blocks creation and displays a clear Spanish duplicate-email error.
5. **Given** the email delivery service experiences a temporary failure while onboarding a valid employee, **When** the Administrator confirms creation, **Then** the employee account remains created and persisted, the Administrator still sees the one-time generated corporate email and temporary password on screen, and a clear Spanish notice warns that automatic email delivery could not be completed.

---

### User Story 3 - View Establishment Staff and Modify Assigned Roles (Priority: P1)

An authenticated Administrator views the active staff roster of their assigned establishment—showing each member's full name, corporate login email, personal contact email, and current role—and updates any staff member's role among `Administrador`, `Chef`, and `Encargado de mostrador` (`Administrador 3.1.2`). The system protects establishment governance by rejecting any role change (whether self-demotion or demoting another administrator) that would leave the establishment with zero active `Administrador` accounts. Approved role changes take immediate authoritative effect on subsequent protected actions and synchronize active client sessions in real time so affected employees—including an Administrator with peer administrators who changes their own role—are automatically routed to their newly authorized view (`/admin`, `/kitchen`, or `/counter`).

**Why this priority**: Role assignment and live view restriction (`Administrador 3.1.2`) enforce operational separation of duties across administration, kitchen, and counter while preventing accidental administrative lockout.

**Independent Test**: Can be fully tested by listing staff for an establishment, changing a Chef to Counter Manager (and verifying immediate server-side denial on kitchen actions plus automatic client redirection to `/counter`), attempting to demote the sole active Administrator (expecting rejection), adding a second Administrator and having one Administrator demote themselves or the other (expecting success and immediate redirection when self-demoted), and verifying staff from other establishments cannot be listed or modified.

**Acceptance Scenarios**:

1. **Given** an establishment with active staff members, **When** an authenticated Administrator opens the staff roster, **Then** the system displays only active staff belonging to that Administrator's establishment with their name, corporate login email, personal contact email, and current Spanish role label.
2. **Given** an active employee (for example a `Chef`) in the Administrator's establishment, **When** the Administrator changes that employee's role to `Encargado de mostrador` (or `Administrador`) and saves, **Then** the updated role is persisted immediately, subsequent requests from that employee are governed strictly by the new role, and an active session for that employee synchronizes and redirects automatically to the new authorized view (`/counter` or `/admin`).
3. **Given** an establishment with only one active `Administrador`, **When** that Administrator attempts to change their own role (or any request attempts to change that sole Administrator's role) to `Chef` or `Encargado de mostrador`, **Then** the system rejects the change, preserves the `Administrador` role, and displays a clear Spanish error explaining that the establishment cannot be left without an active administrator.
4. **Given** an establishment with at least two active `Administrador` accounts, **When** one Administrator changes their own role to `Chef` or `Encargado de mostrador`, **Then** the system persists the new role, updates their active session context, and immediately redirects them to `/kitchen` or `/counter` while removing access to `/admin`.
5. **Given** an Administrator of Establishment A, **When** they attempt to view or change the role of a staff member belonging to Establishment B, **Then** the system denies the action without disclosing or altering Establishment B's staff data.

---

### Edge Cases

- **Name normalization in corporate email generation:** Multi-word names, uppercase letters, extra whitespace, diacritics/accents (e.g., `María José`, `Pérez Ñuñez`), and non-alphanumeric punctuation MUST normalize to ASCII lowercase using the first normalized word of first name and the first normalized word of last name separated by a dot (e.g., `maria.perez@<slug-comedor>.com`); if normalization leaves an empty segment, a safe fallback prefix MUST still yield a valid unique corporate email.
- **Email uniqueness across personal contact and login addresses:** A staff member's generated corporate email (`@<slug-comedor>.com`) MUST NOT collide with any existing login email in the system, and personal contact email duplication checks among staff MUST trim whitespace and ignore letter casing.
- **Self-service / Diner registration compatibility:** Because personal contact emails are stored separately from staff login emails, an existing Diner who already uses `user@example.com` CAN still be onboarded as staff with personal contact email `user@example.com` (receiving a separate corporate login email), and vice versa.
- **Incomplete or malformed onboarding inputs:** Empty first name, empty last name, malformed personal contact email, or an invalid/disallowed role (such as `DINER`) MUST be rejected on both client and server with inline Spanish validation messages.
- **All seven days marked closed:** An Administrator MAY mark all seven days of the week as closed (for example, during holiday closure); saving this valid configuration MUST succeed and cause the establishment's live status to report closed (`"Cerrado"`).
- **Schedule boundary times and platform-disabled establishments:** At the exact opening time (`now == openTime`), an enabled establishment is open; at the exact closing time (`now == closeTime`), it is closed. If the establishment is disabled at the platform level, its schedule MAY still remain stored, but it MUST remain unavailable/closed to Diners and block Staff sign-in per existing platform rules.
- **Default schedule for pre-existing establishments:** Pre-existing and seeded establishments MUST preserve their current open/closed state when weekly schedules are initialized: establishments previously marked open start open 24/7 across all seven days (so dev venues like `Comedor Central` and `Comedor Unión` remain open until customized), and establishments previously marked closed (such as `Comedor Norte`) start closed across all seven days. Viewing `/admin` before custom edits MUST clearly display this initialized weekly state.
- **Non-admin access attempts:** Authenticated `CHEF`, `COUNTER_MANAGER`, or `DINER` users attempting to open or invoke staff onboarding, role assignment, or schedule configuration capabilities MUST be denied server-side and redirected client-side to their own authorized home view.
- **UI layout ownership & state coverage:** The specification intentionally avoids prescribing visual layout patterns (such as tabs vs. sidebar vs. sub-routes) so the `impeccable` design workflow owns the surface architecture under `Porcelana & Azul Real`, while requiring complete Spanish loading skeletons, empty states, inline validation errors, and confirmation feedback.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow only authenticated Administrators (`ADMIN`) to view and update the weekly operating schedule (Monday through Sunday) exclusively for their own assigned establishment (strict single-establishment isolation).
- **FR-002**: Each day in the weekly operating schedule MUST support an open/closed flag and opening/closing times; whenever a day is marked open, the system MUST require valid times and enforce opening time strictly earlier than closing time on both client and server, rejecting closing times earlier than or equal to opening times with a clear Spanish validation error.
- **FR-003**: System MUST persist each establishment's weekly operating schedule alongside its regional timezone fixed to `America/Argentina/Buenos_Aires` (not user-editable in `/admin` for this module) and dynamically compute the establishment's live `open` status (`"Abierto"` / `"Cerrado"`) from the current day and time in that timezone whenever the establishment is platform-enabled.
- **FR-004**: Existing establishment summaries visible to Diners and Staff MUST reflect the dynamically evaluated open/closed status derived from the persisted weekly schedule.
- **FR-005**: System MUST allow only authenticated `ADMIN` users to create new active staff accounts assigned exclusively to their own establishment by providing first name (`nombre`), last name (`apellido`), personal contact email (`email personal`), and initial role (`CHEF`, `COUNTER_MANAGER`, or `ADMIN`), strictly rejecting `DINER` or unrecognized roles.
- **FR-006**: System MUST validate required staff fields (non-empty trimmed first and last names, valid email format for personal contact email, valid staff role) on both client and server with inline Spanish error messages.
- **FR-007**: System MUST store each staff member's personal contact email separately from their staff login email so employees remain unrestricted from registering or signing in as Diners using their personal email, and MUST reject duplicate personal contact emails across staff accounts (case-insensitive, trimmed) with a clear Spanish error.
- **FR-008**: Upon valid employee creation, the system MUST automatically generate a unique corporate login email formatted as `<first-normalized-word-of-first-name>.<first-normalized-word-of-last-name>@<establishment-slug>.com` (appending an incrementing numeric suffix `2`, `3`, etc. whenever a collision occurs) and a secure random temporary password meeting system password strength rules, storing only the irreversible password hash.
- **FR-009**: Upon employee creation, the system MUST attempt to send a Spanish notification email to the employee's personal contact email containing both the generated corporate login email and the temporary password via a decoupled email delivery abstraction; if email delivery fails, the system MUST log the failure and keep the created staff account persisted without rolling back (no persistent background retry queue is required in Sprint 1 because credentials are shown once on screen).
- **FR-010**: Immediately upon successful employee creation, the system MUST display the generated corporate login email and temporary password once in the administration interface (with a clear notice if email delivery failed) so the Administrator can share or verify access, without ever exposing plaintext passwords again in subsequent views or listings.
- **FR-011**: System MUST allow authenticated `ADMIN` users to view the list of active staff accounts belonging exclusively to their assigned establishment (displaying full name, corporate login email, personal contact email, and current role) and update any member's role among `ADMIN`, `CHEF`, and `COUNTER_MANAGER`.
- **FR-012**: System MUST enforce last-administrator protection: any role update (including self-demotion or demoting another administrator) that would reduce the number of active `ADMIN` accounts in that establishment to zero MUST be rejected with a clear Spanish error.
- **FR-013**: Role updates MUST take authoritative effect immediately on the server for all subsequent authenticated requests by that employee, and active frontend sessions MUST synchronize with the server's current role state (including upon reload, session check, forbidden response recovery, or self-role change by an Administrator with peers) and redirect automatically to the newly authorized view (`/admin`, `/kitchen`, or `/counter`).
- **FR-014**: System MUST NOT introduce employee suspension/deactivation (`Administrador 3.1.3`), payment method configuration (`Administrador 2.1.2`), or visual branding customization (`Administrador 2.2.1`) in this feature.
- **FR-015**: All `/admin` UI surfaces created or updated for this feature MUST be designed, implemented, and verified via the `impeccable` design workflow (following `DESIGN.md` `"Porcelana & Azul Real"` visual standards, shared design-system primitives, zero emojis, Spanish-only copy, full loading/empty/error/success state coverage, and closing `critique`, `audit`, and `polish` reviews), without prescribing layout structure prematurely in this specification.

### Key Entities *(include if feature involves data)*

- **Establishment**: Dining venue with a unique identifier, display name, URL-safe slug (used for corporate login domains), platform enabled flag, timezone, and dynamic open/closed status derived from its weekly schedule.
- **Establishment Operating Schedule**: Set of seven daily schedule entries (Monday through Sunday) owned by an establishment, each holding an open/closed indicator and local opening and closing times (opening time strictly before closing time when open).
- **Staff Account**: Employee user record linked to exactly one establishment, containing first name, last name, personal contact email (unique across staff), generated corporate login email (globally unique across all users), securely stored credentials, active status, and assigned role (`Administrador`, `Chef`, or `Encargado de mostrador`).
- **Credential Notification**: Outbound onboarding communication sent to a new employee's personal contact email carrying their generated corporate login email, temporary password, establishment name, and assigned role.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An authenticated Administrator can configure and save a full Monday–Sunday operating schedule in under 60 seconds, with 100% of invalid time ranges (`closing <= opening`) blocked before persistence and live open/closed status immediately reflecting the saved schedule.
- **SC-002**: An authenticated Administrator can onboard a new employee in under 30 seconds, producing a unique corporate login email and temporary password on 100% of valid submissions (including homonym collisions), while keeping the employee's personal email 100% available for separate Diner registration.
- **SC-003**: 100% of duplicate personal email attempts among staff and 100% of role modifications that would leave an establishment without an active Administrator are rejected with clear Spanish feedback and zero inconsistent data mutations.
- **SC-004**: 100% of cross-establishment access attempts and non-Administrator attempts to access staff management or operating-hours controls are denied server-side and redirected client-side.
- **SC-005**: 100% of mid-session staff role updates enforce the updated permissions on the next server interaction and transition active sessions to the newly authorized portal view without manual sign-out or redirect loops.
- **SC-006**: 100% of new or updated `/admin` UI components pass visual, accessibility, Spanish-copy, and zero-emoji governance checks under the `impeccable` verification gate.

## Assumptions

- Existing and seeded establishments preserve their prior open/closed status when weekly schedules are initialized (previously open venues start open 24/7 across Monday–Sunday; previously closed venues start closed across Monday–Sunday), and existing seeded staff accounts receive sensible default display names so the `/admin` roster renders cleanly from day one.
- Because self-service password change and password recovery via email belong to Sprint 5 (`Administrador 1.2.1` / `Chef 1.2.1` / `Encargado 1.2.1`), newly onboarded employees sign in directly on `/staff/login` using the generated corporate login email and temporary password.
- Because the Administrator immediately receives the one-time generated corporate email and temporary password on screen upon onboarding, failed outbound onboarding emails are logged and surfaced as a warning without introducing a persistent asynchronous retry queue in Sprint 1 (whereas payment-receipt resilience in Sprint 4 will introduce asynchronous retry per Constitution Principle V).
- Each establishment derives a deterministic, normalized domain slug from its establishment name (e.g., `Comedor Central` -> `comedor-central.com` or similar unique slug) so generated corporate emails are valid and readable; if two establishments share identical normalized names, slug disambiguation ensures uniqueness.
- Employee suspension/deactivation (`Administrador 3.1.3`), payment method toggles (`Administrador 2.1.2`), and brand identity editing (`Administrador 2.2.1`) remain explicitly deferred to Sprints 5 and 6 per `Documentos/Cronograma.md`.
- Visual layout and navigation structure inside `/admin` are intentionally left open in this specification so they are shaped during design/planning via the `impeccable` workflow under `Porcelana & Azul Real`.
