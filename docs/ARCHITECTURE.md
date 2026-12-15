# StyleVault — System Architecture

**Version:** 1.0 | **Phase:** 2 — System Architecture & Database Design  
**Related Documents:** [PRD.md](./PRD.md) | [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) | [API_SPECIFICATION.md](./API_SPECIFICATION.md)

---

## 1. Architectural Overview

StyleVault is a **three-tier, full-stack PERN** (PostgreSQL, Express, React, Node.js) web application organized in a **monorepo**. Its MVP goal is to let users digitize their personal wardrobe, combine items into outfits, and manage saved looks privately.

### Three-Tier Architecture

1. **Presentation Tier (Client — `frontend/`)**
   - Built with **React + Vite** and **Tailwind CSS** (JavaScript).
   - Responsible for rendering the UI, client-side routing, form state, loading/empty/error states, and sending credentialed HTTP requests (`fetch` / `axios` with `credentials: 'include'`) to the backend API.
   - **Never** acts as a security boundary; hiding buttons in React does not protect data.

2. **Application Tier (API Server — `backend/`)**
   - Built with **Node.js** and **Express** (JavaScript).
   - Exposes a RESTful JSON API under `/api/v1`.
   - Handles authentication, authorization (ownership checks), input validation, rate limiting, business logic, and signed-URL generation for private images.

3. **Data & Media Tier**
   - **PostgreSQL** (connected via `node-postgres` / `pg` connection pool): stores structured relational data (`users`, `clothing_items`, `tags`, `clothing_item_tags`, `outfits`, `outfit_items`, `sessions`) using parameterized SQL queries.
   - **Cloudinary** (authenticated/private storage): stores uploaded clothing images outside the database and outside public unauthenticated URLs.

```mermaid
flowchart LR
    User["User Browser\n(React + Vite + Tailwind)"]
    API["Express API Server\n(Node.js)"]
    DB[("PostgreSQL\n(via pg Pool)")]
    Cloud["Cloudinary\n(Private Image Storage)"]

    User -->|"HTTPS JSON / Multipart\n(HTTP-only Cookies)"| API
    API -->|"Parameterized SQL"| DB
    API -->|"Upload / Delete / Sign URLs\n(API Key & Secret)"| Cloud
    User -.->|"Fetch Image via\nShort-Lived Signed URL"| Cloud
```

---

## 2. Monorepo Structure

Keeping `frontend/`, `backend/`, and `docs/` in a single repository simplifies local development, shared planning, and versioned documentation while keeping runtime dependencies separate (`frontend/package.json` and `backend/package.json`).

```text
StyleVault/
├── backend/                  # Node.js + Express API
├── frontend/                 # React + Vite + Tailwind CSS client
├── docs/                     # PRD, Architecture, Schema, API Spec
├── .gitignore                # Ignores node_modules, .env, build outputs, logs
└── README.md                 # Project overview
```

---

## 3. Proposed Backend Folder Structure

The backend uses a **layered architecture** so each file has one clear responsibility. For a beginner, this prevents putting SQL queries, validation, and HTTP response formatting all inside one giant route file.

```text
backend/
├── src/
│   ├── config/
│   │   ├── env.js            # Validates and exports environment variables at startup
│   │   ├── db.js             # Configures and exports the pg Pool instance
│   │   └── cloudinary.js     # Configures Cloudinary SDK credentials
│   ├── middleware/
│   │   ├── auth.js           # Verifies JWT access token cookie -> attaches req.user
│   │   ├── validate.js       # Runs request schema validation (body, params, query)
│   │   ├── rateLimit.js      # Limits repeated requests (especially auth routes)
│   │   ├── upload.js         # Multer memory storage + file type/size checks
│   │   ├── csrf.js           # Origin / CSRF protection for cookie-based auth
│   │   └── errorHandler.js   # Central Express error-handling middleware
│   ├── routes/
│   │   ├── index.js          # Mounts /auth, /users, /dashboard, /clothing, /outfits
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── dashboard.routes.js
│   │   ├── clothing.routes.js
│   │   └── outfit.routes.js
│   ├── controllers/          # Parse req, call services, send HTTP status + JSON
│   │   ├── auth.controller.js
│   │   ├── user.controller.js
│   │   ├── dashboard.controller.js
│   │   ├── clothing.controller.js
│   │   └── outfit.controller.js
│   ├── services/             # Business logic, ownership rules, transactions, Cloudinary calls
│   │   ├── auth.service.js
│   │   ├── user.service.js
│   │   ├── dashboard.service.js
│   │   ├── clothing.service.js
│   │   ├── outfit.service.js
│   │   └── media.service.js  # Wraps Cloudinary upload, delete, and signed URL generation
│   ├── repositories/         # Pure SQL queries via pg Pool (no req/res knowledge)
│   │   ├── user.repo.js
│   │   ├── session.repo.js
│   │   ├── clothing.repo.js
│   │   └── outfit.repo.js
│   ├── utils/
│   │   ├── AppError.js       # Custom operational error class with HTTP status & code
│   │   ├── tokens.js         # JWT sign/verify and SHA-256 refresh token hashing
│   │   └── asyncHandler.js   # Catches async errors and forwards them to next(err)
│   ├── app.js                # Express app setup (helmet, cors, cookies, routes, errorHandler)
│   └── server.js             # Loads env, tests DB connection, starts HTTP server
├── tests/                    # API integration & unit tests
├── .env.example              # Template of required environment variables (no secrets)
└── package.json
```

### Component Responsibilities

| Layer | Responsibility | What it must NOT do |
|---|---|---|
| **Config (`config/`)** | Initializes `pg` Pool, Cloudinary SDK, and validates required env vars on boot. | Contain business logic or route handlers. |
| **Routes (`routes/`)** | Maps HTTP method + path to middleware and controller functions. | Read `req.body` directly or run SQL. |
| **Middleware (`middleware/`)** | Cross-cutting concerns: auth, CSRF, rate limiting, file upload, validation, errors. | Contain domain business rules. |
| **Controllers (`controllers/`)** | Extracts validated inputs from `req`, calls a service, formats HTTP response. | Write SQL queries or hash passwords. |
| **Services (`services/`)** | Enforces business rules, ownership checks, DB transactions, and Cloudinary calls. | Depend on Express `req`/`res` objects. |
| **Repositories (`repositories/`)** | Executes parameterized SQL (`$1, $2, ...`) using `pg` Pool and returns rows. | Decide HTTP status codes or call Cloudinary. |

---

## 4. Database Connectivity (`node-postgres` / `pg`)

StyleVault uses `pg.Pool` instead of opening a new PostgreSQL connection on every request:
- **Connection Pooling:** Reuses a pool of open TCP connections to PostgreSQL, reducing latency under concurrent requests.
- **Parameterized Queries:** Every query passes user input as bound parameters (`pool.query('SELECT * FROM clothing_items WHERE id = $1 AND user_id = $2', [itemId, userId])`), preventing SQL injection.
- **Transactions:** Multi-step writes (e.g., creating an outfit and inserting rows into `outfit_items`, or rotating a refresh token in `sessions`) use a dedicated `client = await pool.connect()` wrapped in `BEGIN` / `COMMIT` / `ROLLBACK` inside a `try/catch/finally` block (`client.release()`).

---

## 5. Request–Response Lifecycle

1. Client sends an HTTP request (with `HttpOnly` cookies attached automatically by the browser).
2. **Global Middleware** (`helmet`, `cors`, `cookie-parser`, `express.json`) parses headers, cookies, and JSON body.
3. **Rate Limiter** checks request frequency (stricter limits on `/auth/*`).
4. **CSRF / Origin Check** verifies state-changing requests originate from the allowed frontend origin.
5. **Auth Middleware** (`requireAuth`) reads the `access_token` cookie, verifies the JWT signature and expiry, and attaches `req.user = { id, email }`.
6. **Validation Middleware** validates `req.params`, `req.query`, and `req.body` (and `multer` validates file type/size on uploads). Invalid input returns `400` immediately.
7. **Controller** passes cleaned data + `req.user.id` to the **Service**.
8. **Service** enforces business rules and ownership, calls **Repository** (SQL via `pg`) and/or **Media Service** (Cloudinary).
9. **Controller** returns a consistent JSON response (`200`, `201`, etc.), or `asyncHandler` forwards any thrown `AppError` / unexpected error to **`errorHandler`**.

---

## 6. Authentication & Session Flows

StyleVault uses **JWT access tokens + rotating refresh tokens stored in HTTP-only cookies**, backed by a `sessions` table in PostgreSQL.

### Why Two Tokens?
- **Access Token (JWT, ~15 minutes):** Stateless and fast to verify on every API request without hitting the `sessions` table. Short lifetime limits exposure if leaked.
- **Refresh Token (Opaque random string, ~7 days):** Stored as a **SHA-256 hash** in `sessions.refresh_token_hash` (never stored in plain text). Allows StyleVault to **revoke** sessions on logout or suspicious activity, solving the classic problem that plain JWTs cannot be invalidated early.

### Password Security & Change Flow
- Passwords are hashed using **bcrypt** (recommended cost factor `10`–`12`) before saving to `users.password_hash`.
- `password_hash` is never selected or returned in API responses.
- Password validation requires a minimum of 8 characters (up to 72 bytes for bcrypt) and supports strong passphrases.
- Authenticated password changes (`PATCH /api/v1/users/me/password`) require verifying the current password via `bcrypt.compare`, updating `password_hash`, and revoking all other active `sessions` for that user so stolen refresh tokens cannot persist.

### Registration Flow
1. User submits `name`, `email`, `password` to `POST /api/v1/auth/register`.
2. Backend validates input, normalizes email (lowercase + trim), checks uniqueness.
3. Password is hashed with `bcrypt`.
4. User row is created in `users`, a session row is created in `sessions`, and both `access_token` and `refresh_token` are set in `HttpOnly` cookies.

### Login, Refresh Rotation & Logout Sequence

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend
    participant API as Express API
    participant DB as PostgreSQL

    Note over User,DB: Login Flow
    User->>FE: Submit email & password
    FE->>API: POST /api/v1/auth/login
    API->>DB: SELECT user by email
    API->>API: bcrypt.compare(password, password_hash)
    API->>DB: INSERT INTO sessions (refresh_token_hash, expires_at)
    API-->>FE: 200 OK + Set-Cookie (access_token, refresh_token)

    Note over User,DB: Token Refresh Rotation
    FE->>API: POST /api/v1/auth/refresh (with refresh_token cookie)
    API->>DB: SELECT session WHERE refresh_token_hash = sha256(token)
    alt Token valid & not revoked & not expired
        API->>DB: Mark old session revoked + INSERT new session (atomic transaction)
        API-->>FE: 200 OK + Set-Cookie (new access_token, new refresh_token)
    else Token already revoked (Reuse Detected!)
        API->>DB: Revoke ALL active sessions for user_id
        API-->>FE: 401 Unauthorized (clear cookies)
    end

    Note over User,DB: Logout Flow
    FE->>API: POST /api/v1/auth/logout
    API->>DB: UPDATE sessions SET revoked_at = NOW() WHERE refresh_token_hash = ...
    API-->>FE: 200 OK (clear access_token & refresh_token cookies)
```

---

## 7. Security Architecture

### Authentication vs. Authorization
- **Authentication ("Who are you?"):** Verifying the user's identity via `access_token` JWT in `requireAuth`. Fails with `401 Unauthorized`.
- **Authorization ("Are you allowed to do this?"):** Verifying that the authenticated user owns the requested resource. Fails with `403 Forbidden` or `404 Not Found` (returning `404` when a resource ID doesn't exist or belongs to someone else avoids leaking whether an ID exists).

### Resource Ownership Checks
- Every query for `clothing_items`, `tags`, and `outfits` scopes by `user_id = req.user.id`.
- When attaching tags to a clothing item, tags are looked up or created strictly within `req.user.id`'s private tag namespace (`UNIQUE (user_id, name)`), preventing cross-user tag access.
- When creating or updating an outfit, the service verifies that **every** `clothing_item_id` in the request belongs to `req.user.id` and validates canvas coordinates (`posX`, `posY`, `widthPct`, `zIndex`) before writing to `outfit_items`.
- Because images are stored in Cloudinary as `authenticated` (not public), the backend only generates short-lived signed URLs for items owned by `req.user.id`.

### Cookie & Transport Security
| Control | Implementation | Purpose |
|---|---|---|
| **HTTP-only Cookies** | `httpOnly: true`, `secure: true` (prod), `sameSite: 'lax'` | Prevents JavaScript (`document.cookie`) from reading tokens (XSS mitigation). |
| **CORS** | `cors({ origin: ALLOWED_ORIGIN, credentials: true })` | Restricts browser cross-origin API calls to the official frontend domain. |
| **CSRF Protection** | `SameSite=Lax` + `Origin`/`Referer` header check on mutating routes (or double-submit CSRF cookie if cross-site deployment requires `SameSite=None`). | Prevents malicious third-party sites from triggering state-changing requests using the user's cookies. |
| **Validation** | Schema validation on all params, query strings, and bodies before controllers run. | Rejects malformed data, unexpected fields, and oversized payloads early. |
| **Rate Limiting** | `express-rate-limit` (e.g., 10–15 req / 15 min on `/auth/login` & `/auth/register`; broader limit globally). | Mitigates brute-force password guessing and credential stuffing. |
| **Error Handling** | Central `errorHandler` maps `AppError` to clean JSON and hides stack traces in production. | Prevents leaking internal SQL errors, file paths, or secrets. |

---

## 8. Proposed Deployment Architecture

Per the PRD, deployment targets are **Vercel** (frontend) and **Railway** (backend + PostgreSQL), with **Cloudinary** for media, subject to availability and cost.

```mermaid
flowchart TB
    Browser["User Browser"]
    Vercel["Vercel\n(React + Vite Static Build)"]
    RailwayAPI["Railway\n(Node.js + Express API)"]
    RailwayDB[("Railway\n(PostgreSQL)")]
    Cloudinary["Cloudinary\n(Authenticated Media)"]

    Browser -->|"HTTPS"| Vercel
    Browser -->|"HTTPS API Calls\n(Credentials / Cookies)"| RailwayAPI
    RailwayAPI -->|"Internal Private Network"| RailwayDB
    RailwayAPI -->|"HTTPS API"| Cloudinary
    Browser -.->|"Signed Image URLs"| Cloudinary
```

### Key Deployment Considerations (Cross-Origin Cookies)
If the frontend (`*.vercel.app`) and backend (`*.up.railway.app`) are hosted on **different domains**, cookies require `SameSite=None; Secure` to be sent cross-origin, which also makes **explicit CSRF token protection** (e.g., double-submit CSRF cookie + `X-CSRF-Token` header) strongly recommended over `SameSite=Lax` alone. Using a custom subdomain (e.g., `app.stylevault.com` and `api.stylevault.com`) allows `SameSite=Lax`.

---

## 9. Assumptions & Unresolved Design Decisions

1. **Same-site vs. Cross-site Hosting:** Deployment domain structure determines whether cookies use `SameSite=Lax` or `SameSite=None; Secure` + double-submit CSRF tokens.
2. **Clothing Deletion & Outfits (FR07):** Deleting a clothing item removes its `outfit_items` links via `ON DELETE CASCADE`. Unresolved UX choice: should the API silently leave an outfit with fewer items, auto-delete empty outfits, or block deletion until the user confirms?
3. **Cloudinary Delivery Mode:** `authenticated` vs. `private` Cloudinary upload types have slight differences in signed-URL caching and transformations; confirm exact Cloudinary SDK configuration during implementation.
4. **Refresh Token Transport:** Refresh cookie `path` should be scoped to `/api/v1/auth` so it is not transmitted on every `/clothing` or `/outfits` request.
