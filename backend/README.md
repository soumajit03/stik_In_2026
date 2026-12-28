# StikIn Backend

Spring Boot `3.5.16` REST API, MongoDB persistence, and Spring Security authentication foundation for **StikIn** (Java `21` LTS, Maven).

## Prerequisites
- **Java:** `21` LTS (`java -version`)
- **Build tool:** Apache Maven `3.9+` (`mvn -v`)
- **Database:** Local MongoDB (`mongodb://localhost:27017/stikin`) or MongoDB Atlas URI

## Local MongoDB Setup
```powershell
mongosh --eval "db.version()" mongodb://127.0.0.1:27017/admin
```
*(Or Docker: `docker run -d --name stikin-mongo -p 27017:27017 mongo:8`)*

## Environment Variables
Copy `.env.example` values into your shell or IDE run configuration (never commit real secrets):

| Variable | Default (`local`) | Notes |
| --- | --- | --- |
| `STIKIN_PROFILE` | `local` | `local` or `prod` |
| `PORT` | `8080` | HTTP server port |
| `MONGODB_URI` | `mongodb://localhost:27017/stikin` | **Required explicitly in `prod`** |
| `MONGODB_DATABASE` | `stikin` | Target MongoDB database |
| `MONGODB_AUTO_INDEX_CREATION` | `true` (`local`), `false` (`prod`) | Index creation toggle |
| `STIKIN_CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Explicit origins only (wildcard `*` rejected) |
| `STIKIN_REMEMBER_ME_KEY` | Dev fallback in `local` | **Required explicitly in `prod` (`>= 32` chars)** |
| `STIKIN_REMEMBER_ME_VALIDITY_SECONDS` | `1209600` (14 days) | Remember-Me TTL & cookie max-age |
| `STIKIN_SESSION_TIMEOUT` | `30m` | Server-side session idle timeout |
| `STIKIN_COOKIE_SECURE` | `false` (`local`), `true` (`prod`) | **Must be `true` in `prod`** (HTTPS) |
| `STIKIN_COOKIE_SAMESITE` | `lax` | `lax` for same-site; adjust if cross-site HTTPS deployment |
| `STIKIN_BCRYPT_STRENGTH` | `12` (`10` in `test`) | BCrypt work factor (`4`–`31`) |
| `STIKIN_LOG_LEVEL` | `DEBUG` (`local`), `INFO` (`prod`) | Log level for `com.stikin.backend` |

## Authentication, Sessions & CSRF
- **Endpoints:**
  - `GET /api/health` — Public service health check.
  - `GET /api/auth/csrf` — Public CSRF bootstrap; issues the readable `XSRF-TOKEN` cookie.
  - `POST /api/auth/register` — Creates an `ACTIVE` account with BCrypt-hashed password (`201 Created`, `409 Conflict` on duplicate normalized email). Requires CSRF header.
  - `POST /api/auth/login` — Authenticates email/password, rotates session ID, sets `HttpOnly` `STIKIN_SESSION` cookie, and optionally issues revocable MongoDB-backed `STIKIN_REMEMBER_ME` cookie when `rememberMe: true`. Requires CSRF header.
  - `GET /api/auth/me` — Protected; returns fresh safe user payload (`401` when unauthenticated or account disabled).
  - `POST /api/auth/logout` — Invalidates server session, revokes user's MongoDB Remember-Me tokens, and expires both cookies. Requires CSRF header.
- **CSRF SPA Flow (double-submit cookie):**
  1. Call `GET /api/auth/csrf` with credentials (`credentials: 'include'`).
  2. Read the `XSRF-TOKEN` cookie value.
  3. Send it in the `X-XSRF-TOKEN` header on every `POST`/`PUT`/`PATCH`/`DELETE` request.
- **Note on local vs production cookies:** Local dev runs over HTTP (`STIKIN_COOKIE_SECURE=false`, `SameSite=Lax`, explicit `localhost`/`127.0.0.1` origins). Production enforces `STIKIN_COOKIE_SECURE=true`, `STIKIN_REMEMBER_ME_KEY >= 32` chars, explicit HTTPS origins, and zero wildcards.
- **Deferred:** Email verification (`PENDING_VERIFICATION` exists on `AccountStatus` for future use), distributed session store (Redis), Task/Note CRUD (Day 19), Profile endpoints (Day 20), and frontend API integration.

## REST Endpoints Summary
All state-changing requests (`POST`, `PUT`, `DELETE`) require the `X-XSRF-TOKEN` header matching the `XSRF-TOKEN` cookie. Every endpoint except `/api/health`, `/api/auth/csrf`, and `/api/auth/{register,login,logout}` requires an authenticated session.

### Profile (`/api/profile`)
- `GET /api/profile` (`200` / `401`) — Returns the signed-in user's safe profile (`id`, `displayName`, `email`, `status`, `createdAt`, `updatedAt`). Never exposes password hashes, remember-me tokens, or session IDs.
- `PUT /api/profile` (`200` / `400` / `401`) — Updates `displayName` only (trimmed, `2`–`80` chars). `email`, `id`, `status`, and `passwordHash` are immutable and ignored/protected.
  - Request example: `{ "displayName": "Alice Updated" }`
  - Response example: `{ "success": true, "data": { "id": "...", "displayName": "Alice Updated", "email": "alice@stikin.dev", "status": "ACTIVE", "createdAt": "...", "updatedAt": "..." }, "message": "Profile updated successfully", "timestamp": "..." }`

*Security note:* `ActiveUserCheckFilter` verifies account status on every authenticated request (except `/api/auth/logout`), so disabled or deleted accounts are immediately revoked with `401 Unauthorized` across all protected APIs.

### Tasks (`/api/tasks`)
- `POST /api/tasks` (`201`) — Create task for authenticated user (ignores any client-supplied `userId`). Supports `title`, `description`, `category`, `priority` (`easy`/`low`/`medium`/`high`/`critical`), `tags`, `dueDate` (`YYYY-MM-DD`), `dueTime`, `isCompleted`, `completedAt`, `isMissed`, `missedAt`, `isTodayFocus`, `recurrenceFrequency`, `recurrenceSeriesId`, `recurrenceAnchorDate`, `occurrenceDate`, `recurrenceEnabled`.
- `GET /api/tasks` (`200`) — List authenticated user's tasks. Optional filters: `completed`, `missed`, `dueDate`, `category`, `priority` (lowercase accepted), `recurrenceSeriesId`.
- `GET /api/tasks/{id}` (`200` / `404`) — Get single owned task.
- `PUT /api/tasks/{id}` (`200` / `404`) — Partial metadata-preserving update (explicit `clearDescription`, `clearDueDate`, `clearDueTime` flags).
- `DELETE /api/tasks/{id}` (`200` / `404`) — Delete owned task.

### Sticky Notes (`/api/notes`)
- `POST /api/notes` (`201`) — Create note (`title`/`content`, `groupId` default `general`, `color`, `pinned`, `layout`, `reminder`).
- `GET /api/notes` (`200`) — List owned notes pinned-first (`updatedAt` desc). Optional filters: `groupId`, `pinned`, `color`.
- `GET /api/notes/{id}` (`200` / `404`) — Get single owned note.
- `PUT /api/notes/{id}` (`200` / `404`) — Metadata-preserving update (explicit `clearLayout`, `clearReminder` flags).
- `DELETE /api/notes/{id}` (`200` / `404`) — Delete owned note.

### Note Groups (`/api/notes/groups`)
- `GET /api/notes/groups` (`200`) — List groups (auto-ensures default `General` group with `id: "general"`).
- `POST /api/notes/groups` (`201` / `409`) — Create custom group (slugified unique per-user `groupKey`; `general` reserved).
- `PUT /api/notes/groups/{groupKey}` (`200` / `400` / `404`) — Rename custom group (`General` protected).
- `DELETE /api/notes/groups/{groupKey}` (`200` / `400` / `404`) — Safely reassigns all owned notes in that group to `general` and deletes the group (`{ deleted, reassignedCount }`).

### QuickPad (`/api/notes/quick-pad`)
- `GET /api/notes/quick-pad` (`200`) — Fetch structured QuickPad blocks (defaults to one empty paragraph block).
- `PUT /api/notes/quick-pad` (`200` / `400`) — Save ordered `paragraph` / `numbered` blocks with unique block IDs (independent from `notes`).

## Run Locally (PowerShell)
```powershell
cd backend
mvn spring-boot:run
```

## Run Tests & Build Package
```powershell
mvn test package
```
*(MongoDB repository and authentication integration tests run against isolated ephemeral databases `stikin_day17_test_<uuid>` and `stikin_day18_test_<uuid>` that drop automatically on completion; they skip cleanly if MongoDB is unavailable on `127.0.0.1:27017`.)*

## Collections & Package Layout
- `config` — `AppProperties`, `SecurityProperties`, `WebConfig`, `MongoConfig`.
- `common` — `ApiResponse`, `ApiError`, `GlobalExceptionHandler`, `HealthController`.
- `auth` — `AuthController`, `AuthService`, `EmailAlreadyExistsException`, and DTOs (`RegisterRequest`, `LoginRequest`, `AuthUserResponse`, `CsrfTokenResponse`).
- `security` — `SecurityConfig`, `StikInUserPrincipal`, `StikInUserDetailsService`, `RememberMeTokenDocument` (`remember_me_tokens` collection w/ TTL index), `RememberMeTokenRepository`, `MongoPersistentTokenRepository`, `StikInRememberMeServices`, `SpaCsrfTokenRequestHandler`, `CsrfCookieFilter`, `RestAuthenticationEntryPoint`, `RestAccessDeniedHandler`.
- `users` — `UserDocument` (`users`), `AccountStatus`, `UserRepository`.
- `tasks` — `TaskDocument` (`tasks`), `TaskPriority`, `RecurrenceFrequency`, `TaskRepository`.
- `notes` — `NoteDocument` (`notes`), `NoteGroupDocument` (`note_groups`), `QuickPadDocument` (`note_pads`), embedded models, and repositories.
