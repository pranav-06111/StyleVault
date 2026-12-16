# StyleVault Backend

Node.js + Express + PostgreSQL (Neon) REST API for **StyleVault** (ES Modules, JavaScript).

---

## 1. Setup Instructions

```bash
cd backend
npm install
cp .env.example .env
# Populate DATABASE_URL, DIRECT_DATABASE_URL, and JWT_ACCESS_SECRET in .env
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
| `npm test` | `node --test tests/**/*.test.js` | Runs all unit, API, and isolated Neon integration tests. |

---

## 3. Environment Variables

Copy `.env.example` to `.env` (never commit `.env` to Git):

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `5000` | HTTP port the Express server listens on (`1–65535`). |
| `NODE_ENV` | No | `development` | Runtime environment (`development`, `test`, or `production`). |
| `ALLOWED_ORIGINS` | Yes in `production` | `http://localhost:5173` | Comma-separated list of allowed frontend origins for CORS & CSRF checks. |
| `JSON_BODY_LIMIT` | No | `100kb` | Maximum allowed JSON / URL-encoded request body size. |
| `DATABASE_URL` | Yes (`dev`/`prod`) | — | Neon **pooled** PostgreSQL connection string for runtime queries. |
| `DIRECT_DATABASE_URL` | Yes (`dev`/`prod`) | — | Neon **direct** (non-pooled) connection string for migrations & advisory locks. |
| `TEST_DATABASE_URL` | No | — | Isolated test database / Neon test branch URL for integration tests. |
| `JWT_ACCESS_SECRET` | Yes (`dev`/`prod`) | — | Random secret (`>= 32` chars) for signing HS256 JWT access tokens. |
| `JWT_ACCESS_EXPIRES_IN` | No | `15m` | Short-lived access token lifetime. |
| `JWT_REFRESH_EXPIRES_DAYS` | No | `7` | Refresh token / session lifetime in days. |
| `JWT_ISSUER` | No | `stylevault-api` | Expected JWT `iss` claim. |
| `JWT_AUDIENCE` | No | `stylevault-client` | Expected JWT `aud` claim. |
| `BCRYPT_COST` | No | `12` | `bcrypt` salt rounds (`4–14`). |
| `COOKIE_SAMESITE` | No | `lax` | Cookie `SameSite` policy (`lax`, `strict`, or `none`). |
| `AUTH_RATE_LIMIT_WINDOW_MS` | No | `900000` | Auth rate-limiter window (15 min default). |
| `AUTH_RATE_LIMIT_MAX` | No | `10` | Max auth requests per IP per window. |
| `CLOUDINARY_CLOUD_NAME` | Yes (`dev`/`prod`) | — | Cloudinary cloud name for private image storage. |
| `CLOUDINARY_API_KEY` | Yes (`dev`/`prod`) | — | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Yes (`dev`/`prod`) | — | Cloudinary API secret (never commit or log). |
| `MAX_IMAGE_SIZE_MB` | No | `5` | Max garment image upload size in megabytes (`1–20`). |
| `CLOUDINARY_SIGNED_URL_TTL_SECONDS` | No | `900` | Signed image URL expiration in seconds (`60–86400`). |

---

## 4. Authentication Endpoints & Lifecycle

| Method & Path | Auth | Rate Limited | Purpose |
|---|---|---|---|
| `GET /api/v1/auth/csrf` | Public | No | Issues a `csrf_token` cookie and returns `{ csrfToken }` for cross-domain SPAs (`200`). |
| `POST /api/v1/auth/register` | Public | Yes | Registers user, hashes password (`bcrypt`), creates session, sets cookies (`201`). |
| `POST /api/v1/auth/login` | Public | Yes | Verifies credentials, creates session, sets cookies (`200`). |
| `POST /api/v1/auth/refresh` | `refresh_token` cookie | Yes | Atomically rotates refresh token in `sessions`; detects reuse (`200` / `401`). |
| `POST /api/v1/auth/logout` | Optional cookie | No | Revokes current session in `sessions` and clears auth cookies (`200`). |
| `GET /api/v1/auth/me` | Required (`requireAuth`) | No | Returns authenticated user's public profile (`200`). |
| `PATCH /api/v1/users/me` | Required (`requireAuth`) | No | Updates `name` and/or `email` (`email` change requires `currentPassword` + revokes other sessions) (`200`). |
| `PATCH /api/v1/users/me/password` | Required (`requireAuth`) | No | Verifies `currentPassword`, updates hash, revokes all other sessions (`200`). |

### Token, Cookie & Session Architecture
- **Access Token (`access_token` cookie):** Short-lived (`15m`) HS256 JWT containing `sub` (`user.id`), `sid` (`session.id`), `email`, `iss`, and `aud`. Scoped to `Path=/api/v1`, `HttpOnly`, `Secure` in production.
- **Refresh Token (`refresh_token` cookie):** High-entropy opaque token scoped to `Path=/api/v1/auth`, `HttpOnly`, `Secure` in production. Only its **SHA-256 hash** is stored in `sessions.refresh_token_hash`.
- **Refresh-Token Rotation & Reuse Detection:** `POST /api/v1/auth/refresh` locks the session row (`SELECT ... FOR UPDATE`), marks the old session revoked, and issues a new session + token pair. Replaying an already-revoked token triggers `revokeAllUserSessions` for that user.
- **Immediate Session Revocation:** `requireAuth` checks `sessions.revoked_at IS NULL` in PostgreSQL, so logout, password change (for other sessions), and reuse detection immediately invalidate associated access tokens.

### Production Security Considerations
- **Same-Site vs. Cross-Site Cookies:** Use `COOKIE_SAMESITE=lax` when frontend and backend share a root domain (e.g., `app.example.com` & `api.example.com`). If deployed on unrelated domains, `COOKIE_SAMESITE=none` (requires HTTPS `Secure`) must be paired with `GET /api/v1/auth/csrf` (the frontend fetches `csrfToken` via JSON and echoes it in `X-CSRF-Token` without needing to read backend cookies via `document.cookie`).
- **PostgreSQL TLS Compatibility:** `src/config/db.js` enforces `{ rejectUnauthorized: true }` for remote hosts. Using `?sslmode=verify-full` in Neon URLs avoids `pg`'s future-v9 deprecation warning for `sslmode=require` while maintaining strict certificate and hostname verification.
- **Least-Privilege DB Roles:** Run migrations with `DIRECT_DATABASE_URL` (owner) and runtime queries with a restricted role (`SELECT`, `INSERT`, `UPDATE`, `DELETE` only).

---

## 5. Authorization & Resource Ownership

- **Authentication vs. Authorization:** Authentication (`requireAuth`) verifies *who* the caller is via `access_token` + active `sessions` row. Authorization ensures the authenticated user can only read, modify, or delete *their own* resources (`req.user.id`).
- **User-Scoped Repositories:** Every query in `src/repositories/clothing.repo.js`, `tag.repo.js`, and `outfit.repo.js` scopes `SELECT`, `UPDATE`, and `DELETE` by `user_id = req.user.id` and never trusts client-supplied `userId` values. Missing or unowned records return `404 NOT_FOUND` via `assertOwnedResource` (`src/utils/ownership.js`) to avoid disclosing resource existence.
- **Database-Level Composite Foreign Keys (`002_enforce_resource_ownership.sql`):**
  - `clothing_items`, `tags`, and `outfits` carry `UNIQUE (id, user_id)` constraints.
  - `clothing_item_tags` and `outfit_items` carry `user_id` and composite foreign keys referencing `(id, user_id)` with `ON DELETE CASCADE`, making cross-user tag or outfit-item links impossible even at the PostgreSQL level.
- **Mass-Assignment Protection:** `PATCH /api/v1/users/me` uses strict Zod validation (`.strict()`) so unknown fields (`id`, `password_hash`, `role`) are rejected with `400 VALIDATION_ERROR`.

---

## 6. Cloudinary & Image Upload Infrastructure

- **Configuration (`src/config/cloudinary.js`):** Initializes `cloudinary` v2 with `secure: true` (HTTPS only).
- **Upload Validation (`src/middleware/upload.js` & `src/utils/imageValidation.js`):** Uses `multer.memoryStorage()` (max `5 MB` default), checks declared MIME type (`image/jpeg`, `image/png`, `image/webp`), verifies actual magic bytes via `file-type`, and validates container/chunk structure to reject corrupted or truncated images (`400 CORRUPTED_IMAGE`).
- **Private Storage & Expiring Signed Delivery (`src/services/media.service.js`):**
  - Uploads garments to `stylevault/users/<userId>/` with `type: 'authenticated'` so assets are never publicly guessable.
  - `getSignedImageUrl()` uses `cloudinary.utils.private_download_url()` with `expires_at` (`CLOUDINARY_SIGNED_URL_TTL_SECONDS`, `1–86400s`), enforcing real URL expiration on Cloudinary's free plan without requiring paid `auth_token` CDN add-ons.
  - **Bandwidth & CDN Cache Notes:** `private_download_url()` serves original authenticated bytes through Cloudinary's signed download endpoint (counts toward account bandwidth; client-side/browser caching is bounded by short TTLs). `deleteGarmentImage()` passes `invalidate: true` to purge CDN edge caches on deletion, though brief edge propagation delays (~seconds) can occur.
  - **Development API Key Permissions:** Use a scoped API key with Programmable Media upload/delete permissions under `stylevault/users/*` rather than unrestricted admin access.

---

## 7. Testing Instructions

```bash
cd backend
npm test
```

- Set `TEST_DATABASE_URL` to a dedicated Neon test branch to run all live PostgreSQL, authentication, and cross-user authorization integration tests. Never point `TEST_DATABASE_URL` at your development or production database.

## Clothing CRUD API (Phase 8.2)

All `/api/v1/clothing` routes require valid authentication (`requireAuth`), CSRF protection on mutating requests (`POST`, `PATCH`, `DELETE`), and strict server-side ownership scoping (`user_id = req.user.id`). Cross-user or nonexistent resource lookups return `404 NOT_FOUND` without disclosing another user's data.

### Endpoints

| Method | Path | Content-Type | Description |
|---|---|---|---|
| `POST` | `/api/v1/clothing` | `multipart/form-data` | Upload garment image (max 5 MB, JPEG/PNG/WebP) and create item (`201 Created`). |
| `GET` | `/api/v1/clothing` | `application/json` | List authenticated user's items with pagination (`page`, `limit`) and deterministic ordering (`created_at DESC, id DESC`). |
| `GET` | `/api/v1/clothing/:id` | `application/json` | Retrieve a single owned clothing item with a short-lived signed `imageUrl`. |
| `PATCH` | `/api/v1/clothing/:id` | `multipart/form-data` or `application/json` | Update metadata and/or replace garment image (`200 OK`). |
| `DELETE` | `/api/v1/clothing/:id` | `application/json` | Delete an owned clothing item (`200 OK`) or return `409 CLOTHING_IN_USE` if referenced by an outfit. |

### Example Request (`POST /api/v1/clothing`)

```bash
curl -X POST http://localhost:5000/api/v1/clothing \
  -b cookies.txt \
  -F "image=@shirt.png" \
  -F "name=Ivory Cotton Tee" \
  -F "category=tops" \
  -F "color=ivory" \
  -F "fit=regular" \
  -F "season=all_season" \
  -F "isFavourite=false"
```

### Image Upload, Replacement & Compensation Workflow

1. **Creation (`POST`)**: `requireAuth` and `uploadSingleImage` validate the session, file size, MIME type, magic bytes, and image structure before uploading to Cloudinary as an `authenticated` asset. If the PostgreSQL `INSERT` fails afterward, the service immediately compensates by deleting the newly uploaded Cloudinary asset.
2. **Replacement (`PATCH`)**: Ownership is verified in PostgreSQL before any new Cloudinary upload occurs. If the subsequent DB `UPDATE` fails, the old `image_public_id` remains preserved in PostgreSQL and the newly uploaded asset is rolled back in Cloudinary. Once the DB `UPDATE` succeeds, the previous Cloudinary asset is deleted.
3. **Retryable Cleanup Queue (`media_cleanup_queue`)**: If any Cloudinary deletion fails (during compensation, image replacement, or item deletion), the orphaned `public_id`, failure reason, and redacted error are persisted in `media_cleanup_queue` (migration `003_media_cleanup_queue.sql`) so `retryPendingMediaCleanups()` can safely retry cleanup without losing track of orphaned assets.

### Error Responses

- `400 VALIDATION_ERROR` / `INVALID_FILE_TYPE` / `CORRUPTED_IMAGE`: Invalid metadata, malformed UUID, unsupported file content, or truncated image.
- `401 UNAUTHORIZED`: Missing, expired, or revoked authentication session.
- `404 NOT_FOUND`: Clothing item does not exist or belongs to another user.
- `409 CLOTHING_IN_USE`: Clothing item is referenced in `outfit_items` and must be removed from outfits before deletion.
- `413 PAYLOAD_TOO_LARGE`: Uploaded image exceeds the 5 MB limit.
- `502 MEDIA_UPLOAD_FAILED`: Cloudinary upload failed (no database row is created).

## Wardrobe Organization: Tags, Favourites, Search, Filters & Sorting (Phase 8.3)

### Tags (`POST` & `PATCH /api/v1/clothing`)

- Accepts `tags` as a JSON array, repeated `multipart/form-data` fields, or a comma-separated string.
- Normalizes tag names (`trim().toLowerCase()`), deduplicates, enforces at most 15 tags per item and 50 characters per tag, and syncs `tags` + `clothing_item_tags` atomically inside a PostgreSQL transaction.
- Sending `tags: []` or `tags: ""` on `PATCH /api/v1/clothing/:id` clears all tag associations for that item.
- Tags are strictly user-scoped (`UNIQUE (user_id, name)` + composite foreign key `(tag_id, user_id)`).

### Favourites

- Toggle favourite status via `PATCH /api/v1/clothing/:id` (`isFavourite: true | false`) or set `isFavourite` on `POST /api/v1/clothing`.
- Filter favourites via `GET /api/v1/clothing?favourite=true` (or `false`).

### Search, Filters, Sorting & Pagination (`GET /api/v1/clothing`)

| Query Param | Type / Values | Description |
|---|---|---|
| `search` | string (max 100 chars) | Case-insensitive `ILIKE` match on `name`, `brand`, `color`, `notes`, and assigned `tags` (with `\`/`%`/`_` wildcard escaping and `EXISTS` to prevent duplicate rows). |
| `category` | `tops`, `bottoms`, `outerwear`, `dresses`, `ethnic_wear`, `footwear`, `accessories` | Filter by category. |
| `color` | string (max 50 chars) | Case-insensitive colour filter. |
| `fit` | `slim`, `regular`, `tailored`, `relaxed`, `oversized`, `draped`, `cropped` | Filter by fit. |
| `season` | `all_season`, `autumn_winter`, `spring_summer` | Filter by season. |
| `gender` | `unisex`, `womens`, `mens` | Optional inclusive gender filter. |
| `favourite` | `true` \| `false` | Filter by favourite status. |
| `tag` | string (max 50 chars) | Filter by normalized user-scoped tag name. |
| `sort` | `newest` (default) \| `oldest` \| `name_asc` | Allowlisted SQL sort expression with deterministic `id` tie-breaker. |
| `page` | integer >= 1 (default `1`) | Page number. |
| `limit` | integer `1..50` (default `12`) | Page size. |

**Example Request:**

```bash
curl "http://localhost:5000/api/v1/clothing?search=atelier&category=tops&favourite=true&tag=minimal&sort=name_asc&page=1&limit=12" \
  -b cookies.txt
```

## Outfit Management & Canvas Persistence (Phase 8.4)

All `/api/v1/outfits` endpoints require authentication (`requireAuth`), CSRF protection on mutations (`POST`, `PATCH`, `DELETE`), and strict user ownership (`user_id = req.user.id`). Cross-user or nonexistent outfit/clothing references return `404 NOT_FOUND`.

### Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/outfits` | Atomically create an outfit and its `outfit_items` canvas layout (`201 Created`). |
| `GET` | `/api/v1/outfits` | List outfits with `search`, `occasion`, `season`, `gender`, `favourite`, `sort`, and pagination (`200 OK`). |
| `GET` | `/api/v1/outfits/:id` | Retrieve a single outfit with populated clothing details and signed `imageUrl`s (`200 OK`). |
| `PATCH` | `/api/v1/outfits/:id` | Update metadata and/or replace `items` + canvas geometry inside a locked transaction (`200 OK`). |
| `DELETE` | `/api/v1/outfits/:id` | Delete an outfit and its `outfit_items` rows while preserving clothing items and Cloudinary assets (`200 OK`). |

### Canvas Coordinate Semantics & Validation

- Normalized percentage coordinates allow responsive canvas reconstruction across screen sizes:
  - `posX`: finite number `0..100` (rounded to 2 decimal places, default `0`)
  - `posY`: finite number `0..100` (rounded to 2 decimal places, default `0`)
  - `widthPct`: finite number `> 0` and `<= 100` (rounded to 2 decimal places, default `25`)
  - `zIndex`: integer `0..1000` (default `1`)
- Outfits require `1..12` unique `clothingItemId`s (`POST` and when `items` is provided on `PATCH`). Omitting `items` on `PATCH` preserves the existing canvas layout.
- Concurrent `PATCH` requests lock the outfit row (`SELECT ... FOR UPDATE`) inside a PostgreSQL transaction to prevent partial or interleaved canvas updates.

### Example Request (`POST /api/v1/outfits`)

```bash
curl -X POST http://localhost:5000/api/v1/outfits \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "name": "Campus Casual",
    "occasion": "casual",
    "season": "all_season",
    "isFavourite": true,
    "items": [
      { "clothingItemId": "c1111111-0000-4000-8000-000000000001", "posX": 12.5, "posY": 8.0, "widthPct": 32.0, "zIndex": 1 }
    ]
  }'
```

## Dashboard & Personal Lookbook APIs (Phase 8.5)

### `GET /api/v1/dashboard`

Requires authentication (`requireAuth`) and rejects unknown query parameters (`400 VALIDATION_ERROR`). Derives `userId` exclusively from the verified session.

#### Statistics & Collections Returned

- `stats.totalClothingItems`: Total `clothing_items` owned by the user (`0` when empty).
- `stats.totalOutfits`: Total `outfits` owned by the user (`0` when empty).
- `stats.totalFavourites`: Total `clothing_items` where `is_favourite = TRUE` (`0` when empty).
- `stats.byCategory`: Object mapping each present category to its count (`{}` when empty).
- `recentClothing`: Up to `8` most recently created clothing items (`created_at DESC, id DESC`), with tags and fresh signed `imageUrl`s.
- `favouriteClothing`: Up to `8` favourited clothing items (`updated_at DESC, created_at DESC, id DESC`), with tags and fresh signed `imageUrl`s.
- `recentOutfits`: Up to `6` most recently created outfits (`created_at DESC, id DESC`), including `itemCount` and populated `items` collage preview.

#### Query & Performance Decisions

- Executes aggregate counts, category `GROUP BY`, and bounded recent/favourite queries in parallel (`Promise.all`) without joining `clothing_item_tags` or `outfit_items` during counts, preventing inflated aggregates.
- Batch-loads tags (`findTagsForClothingIdsForUser`) and outfit items (`findOutfitItemsForOutfits`) in single queries to avoid N+1 queries.
- Signed Cloudinary URLs are generated only for the bounded items returned in the response.

### Personal Lookbook Mapping

The Personal Lookbook screen (`/lookbook`) maps directly to the existing `/api/v1/outfits` endpoints (`GET /api/v1/outfits`, `GET /api/v1/outfits/:id`, `PATCH /api/v1/outfits/:id`, `DELETE /api/v1/outfits/:id`), supporting saved outfits, multi-garment collage previews, search, occasion/season/favourite filters, sorting, and pagination without redundant Lookbook endpoints or duplicate image uploads.

## Media Cleanup Worker & Hardening (Phase 8.6)

### Running the Media Cleanup Worker

Orphaned Cloudinary `public_id` entries recorded in `media_cleanup_queue` are processed by the standalone worker (`src/workers/mediaCleanup.worker.js`), which uses `FOR UPDATE SKIP LOCKED` + lease timestamps (`next_attempt_at`) so multiple workers never process the same job, checks `clothing_items` so active assets are never deleted, and applies exponential backoff on failures.

- **Run once (e.g. from cron/scheduler):**
  ```bash
  npm run worker:cleanup -- --once
  ```
- **Run continuously (polling every `CLEANUP_WORKER_INTERVAL_MS`, default `60000` ms):**
  ```bash
  npm run worker:cleanup
  ```
- **Optional Worker Environment Variables:**
  - `CLEANUP_WORKER_INTERVAL_MS` (default `60000`, minimum `5000`)
  - `CLEANUP_WORKER_BATCH_SIZE` (default `20`, max `100`)
  - `UPLOAD_RATE_LIMIT_MAX` (default `60` uploads per `AUTH_RATE_LIMIT_WINDOW_MS`)

### Additional Hardening Controls

- **Concurrent Image Updates**: `PATCH` and `DELETE` on `/api/v1/clothing/:id` lock the target row (`SELECT ... FOR UPDATE`) inside PostgreSQL transactions so the exact superseded `image_public_id` is cleaned up without deleting active assets.
- **Upload Abuse Protection**: Enforces 5 MB file size, `files: 1`, `fields: 20`, `fieldSize: 16 KB`, `parts: 25`, PNG/JPEG dimension limits (`<= 10000px`, `<= 40 MP`), upload rate limiting (`429 TOO_MANY_REQUESTS`), and HTTP `requestTimeout` (`30s`) / `headersTimeout` (`15s`).
