# Lab booking

<!-- Exercise 2. Write the non-goals first. Every acceptance criterion must be checkable in under a minute.
     Keep these headings exactly as they are: the self-checks look for them by name.
     The full target is on the course site under Resources → The course project. -->

## Project option
Lab booking

## Goals
- Let students discover lab rooms and reserve an available time.
- Prevent overlapping bookings for the same lab.

## Non-goals
- Managing building access or physical key handover.
- Replacing the university timetable system.
- Supporting teams larger than the configured lab capacity.

## Constraints
- JavaScript, Express.js, React, PostgreSQL, Docker and Render.
- Authorization must be enforced in services and checked for both HTTP and MCP callers.

## The model feature
<!-- Which model, which modality, and what it does for a user.
     Name three things or the check fails: the input it receives, the output it produces,
     and what happens when the model is slow, rate-limited or wrong. -->
- Model: Google Gemini 2.5 Flash
- Input: a short description of lab work entered by the signed-in user.
- Output: a concise suggested booking title labeled as a suggestion.
- When it fails: an eight-second timeout or provider error returns a deterministic fallback.

## Auth
<!-- Local sign-in plus at least one provider. Say how an account signing in both ways stays one account. -->
- Local: email and password with bcrypt.
- Provider: Google OAuth 2.0 with state and PKCE.
- Linking: match a verified Google email to an existing account and store the Google ID.

## MCP tools
<!-- At least three tools your own MCP server exposes over this project's data.
     Each tool calls the same service functions the HTTP API calls, so the same rules apply.
     A description shorter than 20 characters is not a description. -->
| Tool | What it does | Who may call it |
| --- | --- | --- |
| list_lab_slots | Lists labs and capacities for booking. | Authenticated MCP users with the MCP token |
| create_lab_booking | Creates a booking through overlap and validation rules. | The signed-in owner represented by userId |
| delete_lab_booking | Deletes an owned booking through the ownership check. | The booking owner only |

## UI
<!-- Stack, and the three or more screens. The graded checklist lives in docs/UI.md. -->
- Stack: Express.js, React, and PostgreSQL.
- Screens: sign-in/register, lab and booking list, new booking form, and model title suggestion.

## Architecture
HTTP requests enter Express route handlers, which validate transport concerns and call services. Services hold booking and authorization rules and call repository modules. Repositories contain SQL and are the only modules that write against PostgreSQL. The MCP server calls the same service functions rather than the data layer.
<!-- Exercise 3. One request traced through every layer, naming the file for each one,
     plus one place where your own code does not match this layering. -->
- One traced HTTP request: browser POST `/api/bookings` enters `src/app.js`, calls `createBooking()` in `src/services/bookingService.js`, and then uses `src/data/repository.js` to run SQL through PostgreSQL.
- One traced MCP request: `create_lab_booking` in `mcp-server/server.js` verifies the MCP token and calls the same `createBooking()` service.
- The two entry points share authorization rules, but MCP uses a signed token argument rather than the HTTP session cookie.

## Acceptance criteria
<!-- Every criterion carries an id. A test proves it by naming that id in its title, for example
     test('AC-3 a booking that overlaps another is refused with 409', ...).
     Say who acts, what they see, and what must be true in the database. -->
- [AC-1] A student creates a booking only when the title is present and the time range does not overlap another booking for that lab.
- [AC-2] An account can delete only a booking it owns; another account receives 403 and the row remains.
- [AC-3] A signed-in student sees labs and their own bookings on the bookings screen.
- [AC-4] Registration creates one account for a valid email and password of at least eight characters.
- [AC-5] Valid local credentials start a signed-in session, while invalid credentials receive 401.
- [AC-6] The model feature shows a model or fallback title suggestion, never a provider crash.
- [AC-7] A user without a session receives 401 for booking writes.
- [AC-8] A provider callback with valid state and PKCE signs the same user in.

### Slice 1: sign-in and lab bookings

## Traceability
<!-- Filled in from Exercise 3 onward: each AC id, and the test that names it. -->
| Criterion | Test |
| --- | --- |
| AC-1 | test/bookingService.test.js |
| AC-2 | test/bookingService.test.js |
| AC-3 | test/bookingService.test.js |
| AC-4 | test/authService.test.js |
| AC-5 | test/authService.test.js |
| AC-6 | test/modelService.test.js |
| AC-7 | test/app.test.js |
| AC-8 | test/session.test.js |

## Spec vs result
<!-- After the agent builds the slice: which criteria passed, which it missed or reinterpreted, and what you changed in this spec because of it. -->
- The implementation uses Express routes, shared services, PostgreSQL repositories, and React state screens.
