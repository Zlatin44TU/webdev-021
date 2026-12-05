# Lab Booking

<!-- Exercise 2. Write the non-goals first. Every acceptance criterion must be checkable in under a minute.
     Keep these headings exactly as they are: the self-checks look for them by name.
     The full target is on the course site under Resources → The course project. -->

## Project option
Lab booking for students and laboratory staff.

## Goals
- Let students discover available laboratory sessions and book a place.
- Let laboratory staff create, update, cancel, and inspect sessions.
- Keep one current account across password and provider sign-in.
- Use an AI assistant to suggest a suitable laboratory slot from written requirements.

## Non-goals
- This application does not manage student grades or academic records.
- This application does not issue physical access cards or control lab doors.
- This application does not provide live video, chat, or telepresence for lab work.
- This application does not support recurring payment or paid resource reservations.
- This application does not replace official timetables maintained outside the university.

## Constraints
- Session and booking times must be stored in a database with timezone-safe ISO timestamps.
- The app must reject overlapping bookings and capacities must never be exceeded.
- Passwords must be hashed; provider tokens and API keys must remain in environment variables.
- The main booking flow must work on a phone and with a keyboard.
- Model responses are suggestions only and cannot create or cancel anything directly.

## The model feature
- Model: Gemini 2.5 Flash text model, accessed through a server-side Gemini API client.
- Input: The signed-in user's written lab requirement, equipment needs, duration, preferred date, and the real available sessions for that date.
- Output: A ranked shortlist of suitable sessions with a short reason for each suggestion; the UI marks every item as a suggestion.
- When it fails: The API call times out after 10 seconds or falls back after rate limits or provider errors. The user sees “Suggestions unavailable right now. You can still browse and book sessions,” and the normal booking flow remains usable.

## Auth
- Local: Sign in with email and password; passwords are hashed with a current password-hashing library and passwords are never stored in plaintext.
- Provider: Google OAuth 2.0/OIDC is also supported.
- Linking: If Google supplies the verified email address already used by a local account, the accounts are linked only after explicit owner verification. Otherwise the provider creates a separate account; one account is never merged solely on an unverified email.

## MCP tools
<!-- At least three tools your own MCP server exposes over this project's data.
     Each tool calls the same service functions the HTTP API calls, so the same rules apply.
     A description shorter than 20 characters is not a description. -->
| Tool | What it does | Who may call it |
| --- | --- | --- |
| list_lab_sessions | Lists upcoming lab sessions with capacity, equipment, and remaining places. | Signed-in students and staff |
| get_lab_session | Retrieves one lab session and its current availability for a specific session id. | Signed-in students and staff |
| create_lab_booking | Creates a booking only when the session exists and still has an available place. | Signed-in students |
| cancel_lab_booking | Cancels the caller's existing booking and releases its place in the session. | The booking owner or authorized staff |

## UI
- Stack: Server-rendered or SPA frontend in JavaScript/TypeScript, a REST API, and SQLite or PostgreSQL for persistence.
- Screens: Session catalogue, session detail and booking, student bookings, and staff session management. A password sign-in screen and Google sign-in are also required.

## Architecture
<!-- Exercise 3. One request traced through every layer, naming the file for each one,
     plus one place where your own code does not match this layering. -->
- HTTP booking trace: `src/routes/api.js` reads the session and booking id, calls `src/services/labService.js`, which delegates capacity, overlap, and ownership checks to `src/data/labData.js`, and only that data module executes SQLite SQL. The HTTP route translates a service error into a status code and human-readable response.
- MCP booking trace: `mcp-server/server.js` resolves the caller and calls the same `src/services/labService.js` function used by the HTTP route. MCP tools never execute SQL directly.
- Model trace: `src/routes/api.js` forwards suggestion requests to `src/model/geminiClient.js`; the provider call is outside the HTTP layer and has a 10-second abort timeout plus a deterministic fallback.
- One known deviation: the initial Exercise 1 lecture tools in `mcp-server/server.js` read `mcp-server/lectures.json` directly because they are course examples rather than project data. The four Lab Booking tools use the shared project service layer.

## Acceptance criteria
<!-- Every criterion carries an id. A test proves it by naming that id in its title, for example
     test('AC-3 a booking that overlaps another is refused with 409', ...).
     Say who acts, what they see, and what must be true in the database. -->
- [AC-1] A student who signs up for a full session sees “This lab session is full,” and no new row appears in `bookings`.
- [AC-2] A student who signs up for an available session sees the booking confirmed, and exactly one new row appears in `bookings` for that student and session.
- [AC-3] A student whose requested time overlaps another of their bookings receives a conflict message and no booking is created.
- [AC-4] A student who cancels their own upcoming booking sees it marked as cancelled and the session's remaining capacity increases by one.
- [AC-5] A laboratory staff member who creates a session with a start time after its end time sees “Start time must be before end time,” and no session row is created.
- [AC-6] Staff who cancel a session see all of that session's future bookings marked cancelled and no longer count toward the student booking limit.
- [AC-7] A signed-out user who opens the bookings or staff session-management screen is redirected to sign-in and no protected data is shown.
- [AC-8] A student who enters valid password credentials sees their account home; signing in again with the linked Google account resolves to the same database account id.
- [AC-9] When the model times out or returns a rate-limit error, the student sees the fallback message and can still open and book a session normally.
- [AC-10] A model suggestion for a session is labelled as a suggestion, and accepting it cannot save a booking until the student confirms the normal booking action.

### Slice 1: sign-in and session catalogue

## Traceability
<!-- Filled in from Exercise 3 onward: each AC id, and the test that names it. -->
| Criterion | Test |
| --- | --- |
| AC-1 | tests/lab-booking.test.js — `AC-1 a student booking a full session...` |
| AC-2 | tests/lab-booking.test.js — `AC-2 a student booking an available session...` |
| AC-3 | tests/lab-booking.test.js — `AC-3 an overlapping student booking...` |
| AC-4 | tests/lab-booking.test.js — `AC-4 cancelling an upcoming booking...` |
| AC-5 | tests/lab-booking.test.js — `AC-5 staff creating a session with reversed times...` |
| AC-6 | tests/lab-booking.test.js — `AC-6 staff cancellation marks every future booking...` |
| AC-7 | tests/lab-booking.test.js — `AC-7 signed-out users are redirected...` |
| AC-8 | tests/lab-booking.test.js — `AC-8 password sign-in and linked Google sign-in...` |
| AC-9 | tests/lab-booking.test.js — `AC-9 model timeout or provider failure...` |
| AC-10 | tests/lab-booking.test.js — `AC-10 model suggestions are labelled...` |

## Spec vs result
<!-- After the agent builds the slice: which criteria passed, which it missed or reinterpreted, and what you changed in this spec because of it. -->
The Exercise 3 implementation currently uses Express, SQLite, shared JavaScript services, and Node's built-in test runner. All ten acceptance criteria have automated tests named with their AC ids. The model integration uses Gemini 2.5 Flash outside the HTTP route, aborts provider calls after 10 seconds, and exposes the specified fallback text. Booking suggestions are labelled and create no database row. HTTP and MCP both reach the shared lab service; SQL remains in data modules. Password and provider account behavior is implemented with explicit verified-owner linking for a matching account. No acceptance criterion was weakened or removed.
