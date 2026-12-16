# StyleVault Backend

Node.js + Express + PostgreSQL (Neon) REST API for **StyleVault** (ES Modules, JavaScript).

---

## 1. Setup Instructions

```bash
cd backend
npm install
cp .env.example .env
# Populate DATABASE_URL and DIRECT_DATABASE_URL in .env
npm run migrate
npm run dev
```

*(On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.)*

---

## 2. Available npm Scripts

| Script | Command | Purpose |
|---|---|---|
| `npm run dev` | `node --watch src/server.js` | Starts the API server with automatic restart on file changes. |
| `npm start` | `node src/server.js` | Starts the API server in standard/production mode. |
| `npm run migrate` | `node src/db/migrate.js` | Applies all pending SQL migrations using `DIRECT_DATABASE_URL`. |
| `npm run migrate:status` | `node src/db/migrate.js --status` | Displays applied and pending migrations without modifying the database. |
| `npm test` | `node --test tests/**/*.test.js` | Runs all automated unit, API, and migration tests. |

---

## 3. Environment Variables

Copy `.env.example` to `.env` (never commit `.env` to Git):

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `5000` | HTTP port the Express server listens on (`1–65535`). |
| `NODE_ENV` | No | `development` | Runtime environment (`development`, `test`, or `production`). |
| `ALLOWED_ORIGINS` | Yes in `production` | `http://localhost:5173` | Comma-separated list of allowed frontend origins for CORS. |
| `JSON_BODY_LIMIT` | No | `100kb` | Maximum allowed JSON / URL-encoded request body size. |
| `DATABASE_URL` | Yes (`dev`/`prod`) | — | Neon **pooled** PostgreSQL connection string for runtime queries. |
| `DIRECT_DATABASE_URL` | Yes (`dev`/`prod`) | — | Neon **direct** (non-pooled) connection string for migrations & advisory locks. |
| `TEST_DATABASE_URL` | No | — | Isolated test database / Neon test branch URL for destructive integration tests. |
| `DB_POOL_MAX` | No | `10` | Maximum clients in the `pg.Pool` (`1–50`). |
| `DB_IDLE_TIMEOUT_MS` | No | `30000` | Idle client timeout in milliseconds. |
| `DB_CONNECTION_TIMEOUT_MS` | No | `5000` | Connection acquisition timeout in milliseconds. |

---

## 4. Neon PostgreSQL: Pooled vs. Direct Connections & Security

- **Pooled (`DATABASE_URL`):** Connects through Neon's PgBouncer pooler (`-pooler` hostname). Used by `src/config/db.js` for application queries (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) to handle concurrent requests efficiently.
- **Direct (`DIRECT_DATABASE_URL`):** Connects directly to PostgreSQL without transaction pooling. Used by `src/db/migrate.js` so DDL statements and session-level `pg_advisory_lock` calls execute reliably.
- **TLS / SSL Verification:** `src/config/db.js` enforces `{ rejectUnauthorized: true }` for all remote PostgreSQL hosts (such as Neon).
- **Least-Privilege Role Strategy:** Run migrations with a privileged owner/migration role (`DIRECT_DATABASE_URL`), while running the production API (`DATABASE_URL`) with a restricted application role granted only `SELECT`, `INSERT`, `UPDATE`, `DELETE` on application tables (no `CREATE`, `DROP`, or `ALTER` privileges).

---

## 5. Database Migrations

Migrations live in `src/db/migrations/` as raw PostgreSQL SQL files (e.g., `001_initial_schema.sql`) and are tracked in `schema_migrations` with SHA-256 checksums:

```bash
npm run migrate:status   # Inspect pending/applied migrations
npm run migrate          # Apply pending migrations in transactions
```

---

## 6. Installed Dependencies

### Production Dependencies
- **`express`**: Web framework for routing, middleware pipelines, and JSON HTTP responses.
- **`pg`**: PostgreSQL client (`node-postgres`) for connection pooling, parameterized queries, and transactions.
- **`dotenv`**: Loads environment variables from `.env` into `process.env`.
- **`cors`**: Configures Cross-Origin Resource Sharing with an explicit origin allowlist and `credentials: true`.
- **`helmet`**: Sets secure HTTP response headers.
- **`morgan`**: Logs incoming HTTP requests in `development` mode.
- **`zod`**: Validates environment variables and incoming request payloads.

### Development Dependencies
- **`supertest`**: Sends in-memory HTTP requests to the Express `app` during automated tests.

---

## 7. Health-Check Endpoint

- **Endpoint:** `GET /api/v1/health`
- **Healthy (`200 OK`):** Reports `status: "ok"` and `database: "connected"` (or `"not_configured"` in DB-less unit test mode).
- **Unavailable (`503 Service Unavailable`):** Returns `{ success: false, error: { code: "DATABASE_UNAVAILABLE", message: "Database connection is unavailable.", details: [] } }` without exposing internal database errors.

---

## 8. Testing Instructions

```bash
cd backend
npm test
```

- Unit, API, and mocked migration/transaction tests run without modifying any database.
- To run live destructive PostgreSQL integration tests (migrations, constraints, rollbacks), set `TEST_DATABASE_URL` to a dedicated Neon test branch or local test database before running `npm test`. Never point `TEST_DATABASE_URL` at your development or production database.
