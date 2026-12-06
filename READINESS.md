# Readiness report: Lab booking

## 1. Live URL and how to verify it
Deployment is not yet complete. A live Render URL will be entered in `course.json` after the service is created and manually verified.

How I checked: the repository and Docker/build configuration have been prepared, but no live URL or public deployment was available in this implementation session.

## 2. Environment variables
| Name | What it is for | Where the value comes from | Secret |
|---|---|---|---|
| `DATABASE_URL` | PostgreSQL connection | Neon dashboard | yes |
| `SESSION_SECRET` | signs the session cookie | `openssl rand -hex 32` | yes |
| `PUBLIC_BASE_URL` | OAuth callback and absolute app URL | Render address | no |
| `PORT` | HTTP listening port | Render or local shell | no |
| `GOOGLE_CLIENT_ID` | Google OAuth client | Google Cloud console | no |
| `GOOGLE_CLIENT_SECRET` | Google OAuth exchange | Google Cloud console | yes |
| `GEMINI_API_KEY` | hosted model calls | provider dashboard | yes |
| `MODEL_NAME` | provider model name | provider configuration | no |
| `MCP_TOKEN` | authenticates MCP project tools | generated and stored in Render environment | yes |

How I checked: compared source reads with `.env.example`; real values were not requested or stored.

## 3. What happens when things fail
The database health route is implemented to return 503 with `{"status":"error","db":"down"}`. Render rollback, real database failure, and broken live JSON behavior still require manual Neon/Render execution.

How I checked: unit tests cover database success and failure branches locally; live rollback timing is pending manual deployment.

## 4. Four states of one screen
The React bookings screen handles loading, content, empty, and error states. The final live screenshots and throttled-network evidence remain to be recorded.

How I checked: the code contains separate loading, content, empty, and error rendering branches.

## 5. Request waterfall
The browser network waterfall is pending manual testing on the deployed React screen.

How I checked: no live browser measurement was available in this implementation session.

## 6. Security basics checked
The app signs sessions in an HttpOnly cookie, rejects unauthenticated writes, and has ownership checks for booking deletion. OAuth state and PKCE helpers are implemented. Live HTTPS, provider sign-in, and second-account deletion must be manually verified.

How I checked: automated tests cover unauthenticated writes and ownership rules; source uses HttpOnly session cookies.

## 7. Known gaps, ranked by risk
1. No live Render deployment or Neon data has been created. Next step: create Neon and Render services, set environment variables, and verify `/health`.
2. Docker could not be built in this environment because the Docker socket was inaccessible. Next step: run `docker build -t myapp .` on a Docker-enabled terminal.
3. OAuth live callback and second-account authorization require manual provider and browser testing. Next step: add the exact Render callback and test local plus live sign-in.
4. Live UI screenshots and network waterfall evidence are missing. Next step: record the four states and model thinking/failure in the live application.
5. Model call cost and provider pricing need a dated published-price record. Next step: add the one-call estimate and provider outage observation.

How I checked: these gaps are based on commands and manual capabilities that remain unexecuted, not guessed as complete.

## 8. Model feature
The model receives a short lab-work description and returns a concise suggested title. The key leaves the app only as an environment variable, and provider calls use Gemini. A missing key or provider failure uses a deterministic fallback after timeout/error handling.

How I checked: automated model tests verify fallback and provider-success behavior without network calls. A live provider cost and outage check remain pending.

## 9. MCP
The MCP server exposes `list_lab_slots`, `create_lab_booking`, and `delete_lab_booking`. Project tools verify `MCP_TOKEN` and call the shared booking service; they do not write SQL directly.

How I checked: MCP conformance and Exercise 3 source checks verify protocol, tool registration, and service-layer routing.
