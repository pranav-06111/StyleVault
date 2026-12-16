# StyleVault Backend

Node.js + Express REST API for **StyleVault** (ES Modules, JavaScript).

---

## 1. Setup Instructions

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

*(On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.)*

---

## 2. Available npm Scripts

| Script | Command | Purpose |
|---|---|---|
| `npm run dev` | `node --watch src/server.js` | Starts the API server with automatic restart on file changes (Node.js built-in `--watch`). |
| `npm start` | `node src/server.js` | Starts the API server in standard/production mode. |
| `npm test` | `node --test tests/**/*.test.js` | Runs all automated unit and integration tests using Node's built-in test runner. |

---

## 3. Environment Variables

Copy `.env.example` to `.env` (never commit `.env` to Git):

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `5000` | HTTP port the Express server listens on (`1–65535`). |
| `NODE_ENV` | No | `development` | Runtime environment (`development`, `test`, or `production`). |
| `ALLOWED_ORIGINS` | Yes in `production` | `http://localhost:5173` | Comma-separated list of allowed frontend origins for CORS. |
| `JSON_BODY_LIMIT` | No | `100kb` | Maximum allowed JSON / URL-encoded request body size. |

---

## 4. Installed Dependencies

### Production Dependencies
- **`express`**: Web framework for routing, middleware pipelines, and JSON HTTP responses.
- **`dotenv`**: Loads environment variables from `.env` into `process.env`.
- **`cors`**: Configures Cross-Origin Resource Sharing with an explicit origin allowlist and `credentials: true`.
- **`helmet`**: Sets secure HTTP response headers (e.g., `X-Content-Type-Options`, `X-Frame-Options`).
- **`morgan`**: Logs incoming HTTP requests in `development` mode.
- **`zod`**: Validates environment variables and incoming request payloads cleanly.

### Development Dependencies
- **`supertest`**: Sends in-memory HTTP requests to the Express `app` during automated tests without binding a network port.

---

## 5. Folder Structure

```text
backend/
├── src/
│   ├── config/
│   │   └── env.js              # Environment loading & Zod validation
│   ├── controllers/
│   │   └── health.controller.js
│   ├── middleware/
│   │   ├── errorHandler.js     # Centralized JSON error formatting
│   │   ├── notFound.js         # 404 handler for undefined routes
│   │   └── validate.js         # Reusable Zod request validator
│   ├── routes/
│   │   ├── health.routes.js
│   │   └── index.js            # Versioned /api/v1 router
│   ├── services/
│   │   └── health.service.js
│   ├── utils/
│   │   ├── apiResponse.js      # Standardized { success, data, meta } helper
│   │   ├── AppError.js         # Operational HTTP error class
│   │   └── asyncHandler.js     # Async route error wrapper
│   ├── validators/
│   │   └── common.validator.js # Shared UUID & pagination schemas
│   ├── app.js                  # Express app configuration (no port binding)
│   └── server.js               # HTTP server startup & graceful shutdown
├── tests/
│   ├── app.test.js             # Health, 404, malformed JSON, CORS & error tests
│   └── env.test.js             # Environment validation unit tests
├── .env.example                # Safe environment variable template
├── package.json
└── README.md
```

---

## 6. Health-Check Endpoint

- **Endpoint:** `GET /api/v1/health`
- **Success Response (`200 OK`):**

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "service": "stylevault-api",
    "environment": "development",
    "uptimeSeconds": 2,
    "timestamp": "2026-12-16T15:50:22.278Z",
    "database": "not_configured"
  }
}
```

*(Note: `database` reports `not_configured` until PostgreSQL connectivity is added in the next phase.)*

---

## 7. Testing Instructions

```bash
cd backend
npm test
```

All tests use Node.js's built-in `node:test` runner and `supertest` against `createApp()` in `src/app.js`.
