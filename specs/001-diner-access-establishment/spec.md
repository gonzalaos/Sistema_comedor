# Feature Specification: Diner Access and Establishment Selection

**Feature Branch**: `spec-001-diner-access-establishment`

**Created**: 2026-11-29

**Status**: Draft

**Input**: User description: "Define the product specification for the first
Sprint 1 module: Diner Access and Establishment Selection (covering user stories
1.1.1, 1.2.1, and 1.5.1 from the Diner backlog)."

## Clarifications

### Session 2026-11-29

- Q: Where should the diner's selected active establishment be persisted? -> A:
  Persist server-side on the Diner Account so it survives reloads,
  sign-out/sign-in, and multiple devices.
- Q: How should the Diner Portal handle explicit sign-out, expired sessions, and
  already-authenticated visits to login or registration? -> A: Provide a
  visible sign-out action (preserving the server-saved establishment), redirect
  expired sessions to sign-in with a Spanish notice, and redirect already-signed
  diners away from login/register to their active venue or venue selection.
- Q: Should repeated failed sign-in attempts trigger temporary throttling or
  account lockout in this iteration? -> A: No throttling or account lockout in
  this iteration; retain uniform invalid-credentials rejection and defer rate
  limiting to future security hardening.
- Q: Should establishment name search ignore Spanish accents and diacritics? ->
  A: Yes, search MUST be both case-insensitive and accent/diacritic-insensitive
  (e.g., `union` matches "Comedor Unión").
- Q: How should establishment loading or selection behave on a temporary server
  or network error? -> A: Display a clear Spanish error state with a retry
  action ("Reintentar"), preserving the diner's active session and search input.

### Session 2026-11-30

- Q: What error banner should appear on `/login` when authentication returns
  HTTP `401` (e.g., Staff account `chef.dev@comedor.local`, wrong password,
  unknown email, or inactive account)? -> A: Show ONLY the single generic Spanish
  invalid-credentials banner (`"Credenciales inválidas."`). Public sign-in `401`
  responses MUST NOT trigger the expired-session notice
  (`"Tu sesión expiró. Inicia sesión nuevamente."`), which is reserved strictly
  for `401` responses on protected endpoints.
- Q: How should available establishments be displayed on `/establishments`? ->
  A: As a clean editorial 2-column table (`Establecimiento`, `Estado`) where
  each entire row is clickable and keyboard-selectable (no separate
  `"Seleccionar"` action column), displaying table-row skeletons while loading
  and a subtle `"Actual"` badge next to the currently active venue when the
  diner arrives from `"Cambiar establecimiento"`.
- Q: Should diners be able to sign out from `/establishments`, and what happens
  to the server-persisted establishment when they do? -> A: Yes. Clicking
  `"Cambiar establecimiento"` preserves the current venue on the server until a
  new one is chosen, and signing out from `/` preserves it (`FR-017`). However,
  signing out from `/establishments` MUST clear the server-persisted active
  establishment first (`DELETE /api/v1/diner/active-establishment`) before
  ending the local session so that upon re-login no venue is selected. If that
  server cleanup fails with a `5xx` or network error, stay on `/establishments`
  and show a Spanish error banner so the diner can retry (whereas `401` clears
  the expired session and redirects to `/login`).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Diner Account Registration (Priority: P1)

A new visitor opens the Diner Portal registration screen, enters an email
address, a password, and a password confirmation, and submits the form to create
a personal diner account. Upon successful registration, the system creates the
account with the Diner role, starts an authenticated session immediately without
requiring prior email verification, and redirects the diner to the establishment
selection screen.

**Why this priority**: Account registration is the primary entry point for new
diners; without it, customers cannot establish identity or access personalized
establishment selection.

**Independent Test**: Can be fully tested by submitting valid and invalid
registration attempts on the Diner Portal and verifying that valid submissions
persist one normalized Diner account, authenticate the session immediately, and
land on establishment selection while invalid attempts persist nothing.

**Acceptance Scenarios**:

1. **Given** a visitor is on the Diner Portal registration form and no account
   exists for `Maria.Lopez@Mail.com`, **When** they enter
   `Maria.Lopez@Mail.com` with surrounding spaces, password `Comida2026`, and
   matching confirmation `Comida2026`, and submit, **Then** the system creates
   an active Diner account under normalized email `maria.lopez@mail.com`, starts
   an authenticated session immediately, and redirects them to the
   establishment selection view.
2. **Given** an active or suspended account (Diner or Staff) already exists for
   `ana@mail.com`, **When** a visitor submits registration with `ANA@mail.com`,
   a valid password, and matching confirmation, **Then** the system rejects
   registration, persists no duplicate account, and displays a clear Spanish
   message indicating the email is already in use.
3. **Given** a visitor is filling out the registration form, **When** they enter
   a malformed email, a password shorter than 8 characters, a password missing a
   letter or a number, or a confirmation that does not match the password,
   **Then** the system blocks submission, displays specific inline validation
   feedback in Spanish under each invalid field, and persists no account.
4. **Given** a visitor enters a password on the registration form, **When** they
   toggle password visibility, **Then** the masked password and confirmation
   fields allow inspecting the entered characters without altering input values.

---

### User Story 2 - Diner Portal Sign-In (Priority: P1)

A registered diner enters their email and password in the Diner Portal sign-in
form to resume access. Authenticated diners without a valid saved establishment
go to establishment selection, whereas returning diners with an active saved
establishment go directly to that establishment's home view. Staff accounts and
invalid credentials are always denied with a uniform generic error message.

**Why this priority**: Returning diners need secure sign-in to preserve their
chosen dining venue across sessions, and strict portal isolation prevents
unauthorized roles from entering the Diner Portal.

**Independent Test**: Can be tested independently by signing in with active
Diner accounts (with and without a saved active establishment), inactive
accounts, wrong credentials, and Staff accounts (Chef, Counter Manager, Admin),
verifying exact routing and uniform rejection behavior.

**Acceptance Scenarios**:

1. **Given** an active Diner account exists for `diner@mail.com` with no active
   establishment saved, **When** the user submits `DINER@mail.com` with
   surrounding spaces and the correct password in the Diner Portal, **Then** the
   system authenticates the session and redirects them to the establishment
   selection view.
2. **Given** an active Diner account has active establishment "Comedor Central"
   saved from a prior session, **When** the diner signs in with valid
   credentials, **Then** the system authenticates the session and redirects them
   directly to the home view of "Comedor Central".
3. **Given** a visitor submits an unregistered email, a wrong password, or an
   inactive/suspended Diner account on the Diner Portal, **When** they attempt
   to sign in, **Then** the system denies access and displays ONLY a single
   generic Spanish invalid-credentials message (`"Credenciales inválidas."`)
   without revealing whether the email exists and without showing a
   session-expired banner.
4. **Given** an active Staff account (Chef, Counter Manager, or Administrator)
   submits its valid credentials on the Diner Portal sign-in form, **When**
   authentication is attempted, **Then** the system denies access and displays
   ONLY the exact same single generic Spanish invalid-credentials message
   without exposing the account's role or existence and without triggering a
   session-expired notice.

---

### User Story 3 - Manual Establishment Search and Selection (Priority: P2)

An authenticated diner opens the establishment selection view, sees all enabled
establishments on the platform with a clear status badge indicating whether each
venue is open ("Abierto") or closed ("Cerrado"), filters the list in real time
by typing part of a venue's name, and selects an establishment (whether open or
closed) to make it their active dining venue.

**Why this priority**: Selecting an active establishment establishes the diner's
operating context for all downstream ordering features in later sprints, while
depending on an authenticated diner session from Stories 1 and 2.

**Independent Test**: Can be tested independently by authenticating any Diner
account, querying enabled (open and closed) and platform-deactivated
establishments, typing matching and non-matching search terms, and selecting
both an open and a closed venue to confirm badges, persistence, and navigation.

**Acceptance Scenarios**:

1. **Given** enabled open establishment "Comedor Central", enabled closed
   establishment "Comedor Norte", and platform-deactivated establishment
   "Comedor Suspendido" exist, **When** an authenticated diner opens
   establishment selection, **Then** the view shows table-row loading skeletons
   while fetching and then displays a 2-column table (`Establecimiento`,
   `Estado`) listing "Comedor Central" with badge "Abierto" and "Comedor Norte"
   with badge "Cerrado" (excluding deactivated venues), where each full row is
   clickable and keyboard-selectable. If the diner arrived via "Cambiar
   establecimiento", the currently active venue row displays a subtle "Actual"
   tag.
2. **Given** the establishment list is displayed, **When** the diner types
   "  norte  " into the search input, **Then** the list filters in real time
   (case-insensitive partial match ignoring leading/trailing whitespace) to show
   "Comedor Norte" with its "Cerrado" status badge.
3. **Given** the diner types `xyz` matching no enabled establishments, **When**
   the filter updates, **Then** the system displays an informative Spanish
   no-results message for the search term along with a quick action to clear
   the search query.
4. **Given** no enabled establishments exist anywhere on the platform, **When**
   the diner reaches the establishment selection view, **Then** the system
   displays a clear Spanish empty state indicating no establishments are
   currently available.
5. **Given** the diner selects open venue "Comedor Central" from the results,
   **When** selection completes, **Then** "Comedor Central" is persisted as
   their active establishment and the diner is navigated to the active
   establishment home view (displaying the venue header, "Abierto" badge, and a
   placeholder area ready for the future Sprint 3 dish catalog).
6. **Given** the diner selects closed venue "Comedor Norte" from the results,
   **When** selection completes, **Then** "Comedor Norte" is persisted as their
   active establishment and the home view displays a clear Spanish "Cerrado"
   status badge informing the diner that the venue is currently closed.

---

### User Story 4 - Active Establishment Persistence and Switching (Priority: P3)

Once a diner has selected an active establishment, that choice survives
browser reloads and subsequent sign-ins. The diner can inspect which
establishment is currently active and switch to another active establishment at
any time, and the system gracefully handles cases where a previously selected
establishment becomes inactive.

**Why this priority**: Persistence across reloads and clean handling of
deactivated venues prevent broken customer sessions in real-world usage, while
building on top of Story 3's selection flow.

**Independent Test**: Can be tested independently by selecting an establishment,
reloading the page, switching to a second active establishment, and simulating
deactivation of the saved establishment before reloading or signing back in.

**Acceptance Scenarios**:

1. **Given** an authenticated diner selected "Comedor Central", **When** they
   reload the browser or sign out from the active establishment home view (`/`)
   and sign back in, **Then** "Comedor Central" remains their active
   establishment on the home view.
2. **Given** the diner is on the active establishment home view for
   "Comedor Central", **When** they choose the option to switch establishments
   and select "Comedor Norte" from the table, **Then** the persisted active
   establishment updates to "Comedor Norte" and the home view reflects the new
   venue.
3. **Given** a diner had "Comedor Central" saved as their active venue, **When**
   "Comedor Central" becomes inactive before the diner's next reload or sign-in,
   **Then** the system clears the stale selection, informs the diner in Spanish
   that the venue is no longer available, and prompts them to choose an active
   establishment.
4. **Given** an authenticated diner is on the establishment selection view
   (`/establishments`, either before choosing a venue or after clicking "Cambiar
   establecimiento"), **When** they click "Cerrar sesión", **Then** the system
   clears their server-persisted active establishment before terminating the
   local session and navigating to `/login`, so that upon signing in again no
   establishment is selected and they land on `/establishments`. If clearing the
   server selection fails with a `5xx` or network error, the diner stays on
   `/establishments` with a Spanish error notice to retry.

### Edge Cases

- **Whitespace and mixed-case emails:** Emails like `User@Mail.COM` with
  surrounding spaces MUST normalize to `user@mail.com` before duplicate
  checking and credential lookup.
- **Invalid password compositions:** Passwords of 8+ characters containing only
  letters (e.g., `abcdefgh`), only numbers (e.g., `12345678`), whitespace
  only (e.g., 8 spaces), or exceeding 72 characters MUST fail validation.
  Passwords MUST be preserved verbatim without trimming (internal spaces are
  permitted if length, letter, and digit rules are met).
- **Subtle password confirmation mismatch:** Confirmation differing by a single
  character or letter case (e.g., `Comida2026` vs `comida2026`) MUST fail
  validation.
- **Cross-portal login attempt:** A Staff account (`CHEF`, `COUNTER_MANAGER`, or
  `ADMIN`) attempting to log in via the Diner Portal MUST receive the exact same
  generic invalid-credentials error as a wrong password.
- **Client validation bypass:** Submitting invalid email, weak password,
  mismatched confirmation, or an inactive establishment selection directly to
  the server MUST still be rejected server-side with no invalid persistence.
- **Zero active establishments:** When no active establishments exist, the
  selection screen MUST show a composed empty state rather than a broken list.
- **Whitespace-only, accented, or special-character search:** Searching with
  only spaces MUST behave like an empty query (showing all enabled venues);
  accented letters MUST fold diacritics and collapse repeated internal spaces
  (e.g., `union` matches "Comedor Unión"), while hyphens and punctuation remain
  literal so unmatched special characters show the no-results state with a
  clear-search action.
- **Closed vs. deactivated establishments:** Selecting an enabled establishment
  currently marked "Cerrado" MUST still succeed and display the "Cerrado"
  notice on the venue home view, whereas platform-deactivated establishments
  MUST remain excluded from search and rejected on selection.
- **Schedule data before Admin 2.1.1 integration:** Enabled establishments
  without configured opening/closing schedules yet MUST derive their initial
  "Abierto" / "Cerrado" badge from their base open/closed state until Admin
  schedule configuration (`2.1.1`) is connected.
- **Unauthenticated or expired session access:** Attempting to access
  establishment selection or the active establishment home view without a
  valid Diner session (including after session expiration) MUST redirect to
  the Diner sign-in view and show a Spanish session-expired notice when
  applicable.
- **Already-authenticated navigation to login or registration:** An
  authenticated diner visiting sign-in or registration MUST be redirected to
  their saved active establishment (or establishment selection if none is set).
- **Reload and switching:** Reloading mid-session preserves the active venue,
  while switching updates the persisted selection without requiring re-login.
- **Establishment fetch or selection failure:** If retrieving establishments or
  saving a selection fails temporarily, the view MUST preserve the diner's
  session and current search query and present a Spanish error message with a
  retry action.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow unauthenticated visitors to register a new
  account via the Diner Portal using email, password, and password
  confirmation.
- **FR-002**: System MUST normalize every submitted email by trimming leading
  and trailing whitespace and converting it to lowercase before uniqueness
  validation, storage, and authentication.
- **FR-003**: System MUST enforce global email uniqueness across all user roles
  and reject registration with a Spanish error message if the normalized email
  is already registered.
- **FR-004**: System MUST require registration passwords to be between 8 and 72
  characters long (within standard 72-byte text limits), contain at least one
  alphabetic letter and at least one numeric digit, preserve entered characters
  verbatim without trimming (allowing internal spaces), and match the password
  confirmation field exactly.
- **FR-005**: System MUST enforce all registration, sign-in, and establishment
  selection rules on both the client and the server; client-side validation
  MUST never be treated as sufficient alone.
- **FR-006**: Upon valid registration, the system MUST assign the Diner role,
  activate the account immediately without requiring email verification, start
  an authenticated session, and redirect the diner to establishment selection.
- **FR-007**: System MUST authenticate registered Diner accounts via email and
  password on the Diner Portal and route authenticated diners to their saved
  active establishment home view if valid, or to establishment selection if none
  is saved.
- **FR-008**: System MUST block non-Diner accounts (`CHEF`, `COUNTER_MANAGER`,
  `ADMIN`) and inactive/suspended accounts from signing in through the Diner
  Portal, returning ONLY the exact same single generic Spanish
  invalid-credentials message (`"Credenciales inválidas."`) used for wrong
  passwords or unknown emails, without triggering any expired-session notice. If
  an authenticated Diner account is suspended mid-session, subsequent protected
  requests MUST reject access and redirect the user to Diner sign-in.
- **FR-009**: Registration and sign-in forms MUST provide field-level inline
  error feedback in Spanish and a toggle to show or hide password input.
- **FR-010**: System MUST restrict establishment search and selection to
  authenticated Diner sessions and redirect unauthenticated access to Diner
  sign-in.
- **FR-011**: System MUST display table-row loading skeletons while retrieving
  enabled establishments, render all enabled venues (both open and closed,
  excluding only platform-deactivated venues) in a 2-column editorial table
  (`Establecimiento`, `Estado`) with full-row clickable/keyboard selection,
  display a Spanish status badge (`"Abierto"` or `"Cerrado"`) per row plus a
  subtle `"Actual"` tag on the currently active venue when switching, and filter
  rows in real time using case-insensitive and accent-insensitive partial name
  matching (ignoring leading/trailing whitespace).
- **FR-012**: System MUST display a clear Spanish empty state when zero enabled
  establishments exist and a Spanish no-results state with a clear-search
  action when a search query matches no enabled establishments.
- **FR-013**: System MUST allow selecting any enabled establishment regardless
  of whether it is currently `"Abierto"` or `"Cerrado"`, and MUST reject any
  attempt to select a platform-deactivated or non-existent establishment.
- **FR-014**: Upon selecting an enabled establishment, the system MUST persist
  the selection server-side on the Diner Account so it survives browser reloads,
  subsequent sign-ins, and multiple devices, navigate to the active
  establishment home view (showing the venue name, its `"Abierto"` or
  `"Cerrado"` status badge, and a placeholder ready for the Sprint 3 catalog),
  and provide a control to switch establishments at any time.
- **FR-015**: If a diner's server-saved establishment is later deactivated on
  the platform, the system MUST clear that stale selection on the account,
  notify the diner in Spanish, and redirect them to select an enabled
  establishment.
- **FR-016**: All user-visible UI labels, placeholders, validation feedback,
  empty states, and error messages MUST be presented in Spanish.
- **FR-017**: System MUST provide an explicit sign-out action (`"Cerrar sesión"`)
  on both the active establishment home view (`/`) and the establishment
  selection view (`/establishments`). Signing out from `/` terminates the
  current session without erasing the server-persisted active establishment
  selection. Signing out from `/establishments` MUST first clear the diner's
  server-persisted active establishment (`DELETE /api/v1/diner/active-establishment`)
  so that signing in again lands on `/establishments` with no venue selected; if
  clearing fails due to a `5xx` or network error, the diner remains on
  `/establishments` with a Spanish error notice to retry (whereas `401` clears
  the expired local session and redirects to `/login`).
- **FR-018**: System MUST redirect expired sessions (HTTP `401` on protected
  requests only, never on public `/login` failures) to Diner sign-in with a
  Spanish notice (`"Tu sesión expiró. Inicia sesión nuevamente."`) and redirect
  already-authenticated diners away from Diner sign-in and registration views to
  their active venue or establishment selection.
- **FR-019**: System MUST display a clear Spanish error state with an explicit
  retry action ("Reintentar") when fetching establishments or persisting a
  selection fails temporarily, without clearing the diner's session or search
  input.

### Key Entities *(include if feature involves data)*

- **Diner Account**: Represents a registered customer on the platform with a
  globally unique normalized email, securely hashed credentials, assigned
  `DINER` role, active/suspended status, and an optional server-persisted
  reference to the currently selected active establishment.
- **Establishment**: Represents a dining venue registered in the platform with
  a unique identifier, display name, platform enabled/deactivated status, and
  current open/closed availability status (`Abierto` / `Cerrado`) shown during
  selection and in the active home view.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: New visitors can complete Diner registration and reach the
  establishment selection view in under 60 seconds (measured from initial form
  load to establishment list display under normal connectivity without server
  outages) when providing valid input.
- **SC-002**: 100% of invalid registration inputs (malformed email, weak
  password, mismatched confirmation, or duplicate email across letter cases)
  are blocked before account creation with clear Spanish error messages.
- **SC-003**: 100% of failed sign-in attempts (wrong password, unknown email,
  inactive account, or Staff account) return the identical generic error
  message without disclosing account existence or role.
- **SC-004**: Returning diners with a saved active establishment reach their
  active establishment home view immediately after sign-in, and search filter
  updates appear instantaneously as the user types without full page reloads.
- **SC-005**: Selected active establishments persist accurately across 100% of
  page reloads and re-logins while the venue remains active, and 100% of
  deactivated venue selections trigger automatic fallback to establishment
  selection.

## Assumptions

- **Pre-existing Establishments & Open/Closed Bridge:** One or more
  establishments (enabled or deactivated, open or closed) are created
  separately via administrative setup or initial seed data. Until Admin story
  `2.1.1` (days and opening/closing hours) is implemented later in Sprint 1,
  each enabled establishment exposes its `"Abierto"` / `"Cerrado"` status from
  its base operational state; once `2.1.1` is connected, that status derives
  from the configured operating schedule. Establishment creation and schedule
  editing remain outside this specification.
- **Staff Accounts:** Staff accounts (`CHEF`, `COUNTER_MANAGER`, `ADMIN`) are
  provisioned separately in the Staff Management module; global email
  uniqueness applies across all user accounts.
- **Sprint 1 Venue Home Placeholder:** Because the dish catalog is delivered in
  Sprint 3, selecting an establishment in this iteration lands on an active
  establishment home view displaying the selected venue header, switching
  option, and a clean placeholder ready for the future catalog.
- **Out of Scope in This Iteration:**
  - Password recovery via email (story `1.3.1`, Sprint 5).
  - Profile editing, dietary restrictions, or optional personal fields
    (`1.4.x`, Sprints 5-6).
  - Staff login, staff onboarding, and role-based staff routing (`Chef`,
    `Encargado`, `Administrador`).
  - Dish catalog browsing, dish details, dish search/filters, cart, checkout,
    payments, and order tracking (Sprints 2-4).
  - Pre-login email verification links and social/OAuth login providers.
  - Sign-in rate limiting, IP throttling, and temporary account lockout after
    repeated failed attempts (deferred to future security hardening).
  - Real-time cross-tab browser synchronization when signing out or switching
    establishments across multiple open tabs (state updates on reload or focus).
