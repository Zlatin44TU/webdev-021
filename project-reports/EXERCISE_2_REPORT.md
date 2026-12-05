# Exercise 2 Progress Report

Date: 2026-12-04

## Completed

### Project specification

Replaced the template in `SPEC.md` with a concrete **Lab Booking** project for students and laboratory staff.

The specification now defines:

- Project goals and five explicit non-goals.
- Technical constraints for time storage, overlap prevention, capacity, authentication, and model behavior.
- A Gemini 2.5 Flash model feature with server-side input, output, timeout, fallback, and user-facing failure behavior.
- Password authentication, Google OAuth, and verified account-linking behavior.
- Four MCP tools:
  - `list_lab_sessions`
  - `get_lab_session`
  - `create_lab_booking`
  - `cancel_lab_booking`
- A planned UI stack and required screens.
- Ten acceptance criteria from `AC-1` through `AC-10`.
- An initial traceability table and a spec-versus-result note.

### Repository setup guidance

Updated `AGENTS.md` with exact available commands, repository conventions, the MCP architecture, test expectations, and existing always-ask rules.

Updated `AGENT_LOG.md` with a 2026-12-04 session entry describing:

- The implementation goal.
- The delegated audit and specification work.
- The checkpoints and result.
- The lack of an existing project preference and the resulting lab booking choice.
- The key design changes made during the session.

Updated `USAGE.md` to convert existing dates to the ISO `YYYY-MM-DD` format required by the self-check and added the 2026-12-04 Copilot session row.

## Validation

Ran:

```bash
node checks/ex2.mjs
```

Result:

- **32/32 checks passed**
- Exercise 2 structure is present.
- The repository has no detected secret leakage.

## Remaining work

Exercise 2 itself is complete at the structural level. Exercise 3 remains responsible for:

- Implementing the HTTP route, service, data-access, and database layers.
- Filling the architecture section of `SPEC.md`.
- Implementing tests for each acceptance criterion.
- Filling the traceability table with test names.
- Configuring the test runner and coverage command.

## Repository state

Modified:

- `SPEC.md`
- `AGENTS.md`
- `AGENT_LOG.md`
- `USAGE.md`

Unrelated untracked file currently present:

- `docs/Exercise 2 · Web Development.pdf`

That file is not included in the proposed Exercise 2 commit below unless it is intentionally being submitted.
