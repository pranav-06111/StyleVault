# StyleVault Production Environment Configuration

This document audits every environment variable used by `frontend/` (`import.meta.env`) and `backend/` (`backend/src/config/env.js`).

---

## 1. Frontend Variables (`frontend/`)

| Variable | Scope | Required in Prod | Default | Sensitivity |
| --- | --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Public (bundled into JS) | Yes | `http://localhost:5000/api/v1` (use `/api/v1` on Vercel same-origin proxy) | Non-secret |

- **Critical Rule:** Never prefix database URLs, JWT secrets, or Cloudinary credentials with `VITE_`. Everything under `VITE_*` is embedded in client-side JavaScript.

---

## 2. Backend Variables (`backend/src/config/env.js`)

### Required in Development & Production
| Variable | Purpose | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Neon **pooled** PostgreSQL URL | Must start with `postgres://` or `postgresql://`; TLS `verify-full` enforced for remote hosts. |
| `DIRECT_DATABASE_URL` | Neon **direct** (non-pooled) URL | Used by `npm run migrate` / `migrate:status` and advisory locks. |
| `JWT_ACCESS_SECRET` | HS256 JWT signing secret | Minimum `32` chars (recommend `64` hex chars). |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud identifier | Private authenticated media storage. |
| `CLOUDINARY_API_KEY` | Cloudinary API key | Backend-only secret. |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | Backend-only secret; never expose to frontend or logs. |
| `CLOUDINARY_ASSET_PREFIX` | Optional namespace prefix | Defaults to `stylevault/<NODE_ENV>` (`stylevault/production` in production). |

### Required in Production Only
| Variable | Purpose | Default in Dev |
| --- | --- | --- |
| `ALLOWED_ORIGINS` | Comma-separated trusted frontend origins for CORS & CSRF Referer checks | `http://localhost:5173` |

### Optional / Tunable
| Variable | Default | Range / Allowed Values |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `test`, `production` |
| `PORT` | `5000` | `1–65535` |
| `JSON_BODY_LIMIT` | `100kb` | Express body-parser size string |
| `DB_POOL_MAX` | `10` | `1–50` |
| `DB_IDLE_TIMEOUT_MS` | `30000` | `1000–300000` |
| `DB_CONNECTION_TIMEOUT_MS` | `15000` | `1000–60000` |
| `JWT_ACCESS_EXPIRES_IN` | `15m` | Short-lived access token TTL |
| `JWT_REFRESH_EXPIRES_DAYS` | `7` | `1–90` |
| `JWT_ISSUER` | `stylevault-api` | Non-empty string |
| `JWT_AUDIENCE` | `stylevault-client` | Non-empty string |
| `BCRYPT_COST` | `12` | `4–14` (keep `12` in production) |
| `COOKIE_SAMESITE` | `lax` | `lax`, `strict`, `none` |
| `AUTH_RATE_LIMIT_WINDOW_MS` | `900000` | `1000–3600000` (15 min) |
| `AUTH_RATE_LIMIT_MAX` | `10` | `1–1000` |
| `UPLOAD_RATE_LIMIT_MAX` | `60` | `1–5000` |
| `MAX_IMAGE_SIZE_MB` | `5` | `1–20` |
| `CLOUDINARY_SIGNED_URL_TTL_SECONDS` | `900` | `60–86400` (15 min) |

### Test-Only
| Variable | Purpose |
| --- | --- |
| `TEST_DATABASE_URL` | Isolated Neon test branch / DB for `backend/tests/**/*.test.js` |

---

## 3. Cookie & Hosting Interaction Requirement

`csrf_token` is issued as a JS-readable cookie (`httpOnly: false`) on the backend origin so `apiClient.js` can read `document.cookie` and send `X-CSRF-Token`. **Same-origin deployment** (frontend and `/api/v1` served under the same origin via reverse proxy/rewrite) is strongly recommended so both `HttpOnly` auth cookies (`SameSite=Lax`) and `csrf_token` work reliably without third-party cookie blocking.
