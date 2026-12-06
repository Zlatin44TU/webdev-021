# Exercise 3 Implementation Report

Date: 2026-12-05

## Summary

Exercise 3 was implemented as a complete JavaScript slice for the Lab Booking project. The application now includes an Express HTTP API, SQLite persistence, shared booking/auth services, a Gemini 2.5 Flash adapter, project-specific MCP tools, and acceptance tests traced to AC-1 through AC-10.

## Runtime and dependencies

Installed runtime dependencies:

- `express`
- `better-sqlite3`
- `dotenv`
- `bcryptjs`
- `express-session`

Installed test dependency:

- `supertest`

Package scripts were added for:

- `npm test`
- `npm run coverage`
- `npm start`
- `npm run dev`
- `npm run mcp`

## Implementation

### Database

Created `migrations/001_lab_booking.sql` with tables for users, provider accounts, laboratory sessions, and bookings. Indexes support session time and booking lookup queries.

Added `src/db.js` to open SQLite databases and apply migrations.

### Data access

Added `src/data/labData.js` for lab-session and booking SQL, including:

- Session listing and availability
- Capacity checks
- Booking overlap checks
- Atomic booking creation and cancellation
- Session cancellation cascades
- Student booking listing

Added `src/data/authData.js` for password lookup, password verification, local account creation, and provider-account linking.

### Services

Added `src/services/labService.js` as the shared business-rule layer used by both HTTP and MCP callers.

Added `src/services/authService.js` for signup, password signin, and verified provider signin behavior.

### HTTP API

Added `src/app.js` and `src/routes/api.js` to provide:

- Password signup and signin
- Google identity signin endpoint
- Session catalogue and detail routes
- Student booking creation/cancellation/listing
- Staff session creation/cancellation
- Model suggestion route

Protected booking and session routes require a signed-in session. HTTP handlers translate service exceptions into status codes and human-readable JSON responses.

### Model feature

Added `src/model/geminiClient.js` for server-side Gemini integration.

The implementation:

- Uses `GEMINI_API_KEY` from the environment
- Calls Gemini 2.5 Flash
- Aborts provider requests after 10 seconds
- Returns a deterministic fallback on missing keys, provider errors, and rate limits
- Marks returned session suggestions as suggestions
- Does not create bookings from model output

### MCP server

Updated `mcp-server/server.js` to retain the Exercise 1 lecture tools and add:

- `list_lab_sessions`
- `get_lab_session`
- `create_lab_booking`
- `cancel_lab_booking`

The project tools resolve the caller by user id and invoke shared lab services. They do not contain SQL.

## Tests

Created `tests/lab-booking.test.js` with 10 Node test cases named for AC-1 through AC-10.

Coverage includes:

- Full-session rejection
- Successful booking
- Overlapping booking rejection
- Booking cancellation
- Invalid staff session times
- Session cancellation cascade
- Protected route redirect
- Password/provider account identity
- Model fallback behavior
- Suggestion-only model output

The model fixture is injected as a fake client, so tests do not call Gemini.

## Documentation

Updated `SPEC.md` with:

- HTTP and MCP architecture traces
- Exercise 3 implementation status
- Test traceability for AC-1 through AC-10
- Spec-vs-result notes

Updated `AGENT_LOG.md` and `USAGE.md` with the implementation session.

## Validation

Commands run:

```bash
npm test
node checks/ex3.mjs
```

Results:

- `npm test`: 10 tests passed, 0 failed
- `node checks/ex3.mjs`: 18/18 checks passed
- HTTP server started successfully at `http://localhost:3000`

## Notes

- The database file `lab-booking.sqlite` is not yet included in the repository and is runtime-generated.
- Provider credentials must remain in environment variables.
- The Exercise 3 PDF under `docs/` is not source code and should be reviewed separately before committing.
