# StyleVault — REST API Specification

**Version:** 1.0 | **Phase:** 2 — System Architecture & Database Design  
**Base Path:** `/api/v1`  
**Related Documents:** [PRD.md](./PRD.md) | [ARCHITECTURE.md](./ARCHITECTURE.md) | [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)

---

## 1. API Conventions

- **Content-Type:** JSON (`application/json`) for all requests and responses, except clothing image uploads which use `multipart/form-data`.
- **Authentication:** `HttpOnly` cookies (`access_token` and `refresh_token`). Frontend requests must include `credentials: 'include'`.
- **Ownership:** Every protected resource is scoped to `req.user.id`. Attempting to access another user's clothing item or outfit returns `404 Not Found` (recommended to avoid leaking resource existence) or `403 Forbidden`.
- **Signed Image URLs:** API responses never return raw Cloudinary secrets or permanent public URLs; they return a short-lived signed `imageUrl` generated on demand from `image_public_id`.

### Standard Response Envelopes

**Success (Single Resource):**
```json
{
  "success": true,
  "data": { }
}
```

**Success (Paginated List):**
```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "limit": 12,
    "total": 34,
    "totalPages": 3
  }
}
```

**Error Response:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input provided.",
    "details": [
      { "field": "email", "message": "Must be a valid email address." }
    ]
  }
}
```

### Standard HTTP Status Codes
| Code | Meaning | Typical Cause |
|---|---|---|
| `200` | OK | Successful `GET`, `PATCH`, `POST` (login/logout/refresh), or `DELETE`. |
| `201` | Created | Successful resource creation (`register`, `POST /clothing`, `POST /outfits`). |
| `400` | Bad Request | Validation failure, malformed UUID, unsupported file type. |
| `401` | Unauthorized | Missing, expired, or invalid `access_token` / `refresh_token`, or bad login credentials. |
| `403` | Forbidden | CSRF/Origin check failed, or forbidden action. |
| `404` | Not Found | Resource does not exist or does not belong to the authenticated user. |
| `409` | Conflict | Duplicate email during registration. |
| `413` | Payload Too Large | Uploaded image exceeds the configured size limit. |
| `429` | Too Many Requests | Rate limit exceeded (e.g., repeated failed logins). |
| `500` | Internal Server Error | Unexpected server, database, or Cloudinary failure. |

---

## 2. Image Upload Requirements (FR05)

- **Endpoint:** `POST /api/v1/clothing` and `PATCH /api/v1/clothing/:id` (when replacing image).
- **Encoding:** `multipart/form-data` with field name `image`.
- **Allowed MIME Types:** `image/jpeg`, `image/png`, `image/webp`.
- **Max File Size:** `5 MB` (configurable via environment variable; enforced in `multer` middleware).
- **Storage:** Uploaded directly from memory buffer to Cloudinary as an **authenticated/private** asset under `stylevault/users/<user_id>/`.

---

## 3. Authentication Endpoints

### `POST /api/v1/auth/register`
Creates a new user account, hashes the password with `bcrypt`, creates a session, and sets `access_token` and `refresh_token` `HttpOnly` cookies.
- **Auth:** Public | **Rate Limit:** Strict (e.g., 10 req / 15 min)
- **Validation:**
  - `name`: required string, 2–100 chars.
  - `email`: required valid email, normalized (lowercase + trimmed).
  - `password`: required string, min 8 chars (max 72 bytes for bcrypt); supports strong passphrases (`12+` chars) as well as mixed-character passwords (`8+` chars with uppercase and number).

**Request:**
```json
{
  "name": "Aanya Sharma",
  "email": "aanya@example.com",
  "password": "StrongPassword123!"
}
```
**Response (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "a1b2c3d4-0000-4000-8000-000000000001",
      "name": "Aanya Sharma",
      "email": "aanya@example.com",
      "createdAt": "2026-12-15T00:00:00.000Z"
    }
  }
}
```

---

### `POST /api/v1/auth/login`
Authenticates credentials and sets `access_token` and `refresh_token` `HttpOnly` cookies.
- **Auth:** Public | **Rate Limit:** Strict
- **Validation:** `email` (valid email), `password` (non-empty string).

**Request:**
```json
{
  "email": "aanya@example.com",
  "password": "StrongPassword123!"
}
```
**Response (`200 OK`):** Same shape as `register`. Invalid email or password returns `401` with generic message `"Invalid email or password."` (never reveals which one failed).

---

### `POST /api/v1/auth/refresh`
Rotates the refresh token: validates `refresh_token` cookie against `sessions`, revokes the old session row, issues a new `access_token` + `refresh_token` pair, and sets updated cookies.
- **Auth:** Valid `refresh_token` cookie (revoked token reuse revokes all user sessions and returns `401`).
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": { "message": "Session refreshed." }
}
```

---

### `POST /api/v1/auth/logout`
Revokes the current session in `sessions` and clears `access_token` and `refresh_token` cookies.
- **Auth:** `access_token` or `refresh_token` cookie
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": { "message": "Logged out successfully." }
}
```

---

### `GET /api/v1/auth/me`
Returns the currently authenticated user's profile (used on page reload to restore session state per FR04).
- **Auth:** Required (`access_token`)
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "a1b2c3d4-0000-4000-8000-000000000001",
      "name": "Aanya Sharma",
      "email": "aanya@example.com",
      "createdAt": "2026-12-15T00:00:00.000Z"
    }
  }
}
```

---

## 4. Profile & Dashboard Endpoints

### `PATCH /api/v1/users/me`
Updates permitted personal details (`name` and/or `email`) for the authenticated user (FR16). Unknown fields are rejected (`400 VALIDATION_ERROR`) to prevent mass assignment.
- **Auth & Ownership:** Required (`req.user.id` only)
- **Validation:**
  - `name` (optional, 2–100 chars).
  - `email` (optional, valid email, normalized lowercase/trimmed). Changing `email` requires `currentPassword` verification (`401` if missing or incorrect), enforces uniqueness (`409 EMAIL_EXISTS`), and revokes all other active `sessions`.
  - `currentPassword` (required only when `email` changes).

**Request:**
```json
{
  "name": "Aanya S."
}
```
**Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "a1b2c3d4-0000-4000-8000-000000000001",
      "name": "Aanya S.",
      "email": "aanya@example.com",
      "updatedAt": "2026-12-15T01:00:00.000Z"
    }
  }
}
```

---

### `PATCH /api/v1/users/me/password`
Changes the authenticated user's password after verifying their current password, and revokes all other active sessions in `sessions`.
- **Auth & Ownership:** Required (`req.user.id` only)
- **Validation:**
  - `currentPassword`: required non-empty string (verified via `bcrypt.compare`; returns `401` if incorrect).
  - `newPassword`: required string, min 8 chars (max 72 bytes), supporting strong passphrases; must differ from `currentPassword`.
  - `confirmPassword`: must match `newPassword`.
- **Session Behaviour:** Updates `users.password_hash` and sets `revoked_at = NOW()` on all other active `sessions` for `req.user.id` (optionally rotating the current session).

**Request:**
```json
{
  "currentPassword": "OldPassword123!",
  "newPassword": "correct horse battery staple",
  "confirmPassword": "correct horse battery staple"
}
```
**Response (`200 OK`):**
```json
{
  "success": true,
  "data": { "message": "Password updated. Other active sessions have been revoked." }
}
```

---

### `GET /api/v1/dashboard`
Returns wardrobe summary counts (`totalFavourites` counts favourited clothing items), category breakdown, up to `8` recently added clothing items, up to `8` favourite pieces, and up to `6` recent saved outfits with `itemCount` and populated `items` collage previews (FR13, FR14, FR15). Empty wardrobes return `0` counts, `{}` for `byCategory`, and `[]` arrays.
- **Auth & Ownership:** Required (`user_id = req.user.id`)
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "stats": {
      "totalClothingItems": 18,
      "totalOutfits": 5,
      "totalFavourites": 4,
      "byCategory": {
        "tops": 6,
        "bottoms": 5,
        "outerwear": 3,
        "footwear": 4
      }
    },
    "recentClothing": [
      {
        "id": "c1111111-0000-4000-8000-000000000001",
        "name": "Ivory Cotton Tee",
        "category": "tops",
        "color": "ivory",
        "fit": "regular",
        "season": "all_season",
        "isFavourite": true,
        "imageUrl": "https://res.cloudinary.com/.../signed-url",
        "createdAt": "2026-12-15T00:10:00.000Z"
      }
    ],
    "favouriteClothing": [],
    "recentOutfits": [
      {
        "id": "f9999999-0000-4000-8000-000000000001",
        "name": "Campus Casual",
        "occasion": "casual",
        "season": "all_season",
        "isFavourite": true,
        "itemCount": 2,
        "createdAt": "2026-12-15T00:20:00.000Z"
      }
    ]
  }
}
```

---

## 5. Clothing Endpoints (FR05–FR08)

### `GET /api/v1/clothing`
Lists the authenticated user's clothing items with search, filtering, sorting, and pagination.
- **Auth & Ownership:** Required (`user_id = req.user.id`)
- **Query Parameters:**
  - `search` (string, optional, max 100 chars): case-insensitive partial match on `name`, `brand`, `color`, `notes`, or assigned `tags` (with wildcard escaping and `EXISTS` deduplication).
  - `category` (enum, optional): `tops`, `bottoms`, `outerwear`, `dresses`, `ethnic_wear`, `footwear`, `accessories`.
  - `color` (string, optional): filter by colour.
  - `fit` (enum, optional): `slim`, `regular`, `tailored`, `relaxed`, `oversized`, `draped`, `cropped`.
  - `season` (enum, optional): `all_season`, `autumn_winter`, `spring_summer`.
  - `gender` (enum, optional): `unisex`, `womens`, `mens`.
  - `favourite` (boolean, optional): `true` to return only favourited items.
  - `tag` (string, optional): filter by normalized tag name (scoped to `req.user.id`).
  - `page` (int, default `1`, min `1`).
  - `limit` (int, default `12`, min `1`, max `50`).
  - `sort` (enum: `newest` | `oldest` | `name_asc`, default `newest`). *(Most-worn sorting is deferred to V2.)*

**Response (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": "c1111111-0000-4000-8000-000000000001",
      "name": "Ivory Cotton Tee",
      "category": "tops",
      "color": "ivory",
      "fit": "regular",
      "brand": "Archive Atelier",
      "gender": "unisex",
      "season": "all_season",
      "isFavourite": true,
      "tags": ["minimal", "daily rotation"],
      "notes": "Everyday staple",
      "imageUrl": "https://res.cloudinary.com/.../signed-url",
      "createdAt": "2026-12-15T00:10:00.000Z",
      "updatedAt": "2026-12-15T00:10:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 12,
    "total": 1,
    "totalPages": 1
  }
}
```

---

### `POST /api/v1/clothing`
Uploads a clothing image and saves metadata (and normalized user-scoped tags inside a transaction).
- **Auth & Ownership:** Required (`user_id = req.user.id`)
- **Content-Type:** `multipart/form-data`
- **Validation:**
  - `image`: required file (`jpeg`, `png`, `webp`, max `5 MB`).
  - `name`: required string, 1–120 chars.
  - `category`: required (`tops`, `bottoms`, `outerwear`, `dresses`, `ethnic_wear`, `footwear`, `accessories`).
  - `color`: required string, 1–50 chars.
  - `fit`: required (`slim`, `regular`, `tailored`, `relaxed`, `oversized`, `draped`, `cropped`).
  - `brand`: optional string, max 100 chars.
  - `gender`: optional (`unisex`, `womens`, `mens`).
  - `season`: optional (`all_season`, `autumn_winter`, `spring_summer`, default `all_season`).
  - `isFavourite`: optional boolean (default `false`).
  - `tags`: optional array of strings (or comma-separated string; normalized lowercase/trimmed, max 15 tags per item, max 50 chars each).
  - `notes`: optional string, max 500 chars.

**Response (`201 Created`):** Returns the created clothing item with signed `imageUrl`.

---

### `GET /api/v1/clothing/:id`
Retrieves a single clothing item owned by the user.
- **Auth & Ownership:** Required (`id = :id AND user_id = req.user.id`).
- **Validation:** `:id` must be a valid UUID (`400` if malformed, `404` if not found or owned by another user).

---

### `PATCH /api/v1/clothing/:id`
Updates clothing metadata (including `isFavourite`, `tags`, `brand`, `gender`, `season`, `notes`) and/or replaces the image.
- **Auth & Ownership:** Required (`id = :id AND user_id = req.user.id`).
- **Validation:** At least one updatable field (`name`, `category`, `color`, `fit`, `brand`, `gender`, `season`, `isFavourite`, `tags`, `notes`, or `image`) must be provided.
- **Response (`200 OK`):** Returns updated clothing item.

---

### `DELETE /api/v1/clothing/:id`
Deletes a clothing item owned by the user and deletes the asset from Cloudinary. If the item is currently referenced by one or more outfits in `outfit_items`, returns `409 Conflict` (`CLOTHING_IN_USE`) so outfits are not silently left broken.
- **Auth & Ownership:** Required (`id = :id AND user_id = req.user.id`).
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": { "message": "Clothing item deleted." }
}
```
- **Conflict Response (`409 Conflict`):** Returned with code `CLOTHING_IN_USE` when the item is used in one or more outfits.

---

## 6. Outfit Endpoints (FR09–FR12, FR15)

### `GET /api/v1/outfits`
Lists the authenticated user's saved outfits with search, occasion/season/favourite filtering, and pagination.
- **Auth & Ownership:** Required (`user_id = req.user.id`).
- **Query Parameters:** `search` (string), `occasion` (enum), `season` (enum), `gender` (enum), `favourite` (boolean), `page` (default `1`), `limit` (default `12`, max `50`), `sort` (`newest` | `oldest` | `name_asc` | `most_pieces`).

**Response (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": "f9999999-0000-4000-8000-000000000001",
      "name": "Campus Casual",
      "occasion": "casual",
      "season": "all_season",
      "gender": "unisex",
      "isFavourite": true,
      "notes": "Comfortable for studio days",
      "items": [
        {
          "clothingItemId": "c1111111-0000-4000-8000-000000000001",
          "name": "Ivory Cotton Tee",
          "category": "tops",
          "color": "ivory",
          "imageUrl": "https://res.cloudinary.com/.../signed-url",
          "posX": 12.5,
          "posY": 8.0,
          "widthPct": 32.0,
          "zIndex": 1
        }
      ],
      "createdAt": "2026-12-15T00:20:00.000Z",
      "updatedAt": "2026-12-15T00:20:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 12, "total": 1, "totalPages": 1 }
}
```

---

### `POST /api/v1/outfits`
Creates a new outfit from the user's own clothing items with persistent canvas coordinates.
- **Auth & Ownership:** Required. Every `clothingItemId` in `items` must belong to `req.user.id`; otherwise the request fails (`400` or `404`) and nothing is saved.
- **Validation:**
  - `name`: required string, 1–120 chars.
  - `occasion`: required (`casual`, `everyday`, `formal`, `work`, `streetwear`, `occasionwear`, `ethnic_wear`, `gallery`, `travel`).
  - `season`: optional (`all_season`, `autumn_winter`, `spring_summer`, default `all_season`).
  - `gender`: optional (`unisex`, `womens`, `mens`).
  - `isFavourite`: optional boolean (default `false`).
  - `notes`: optional string, max 500 chars.
  - `items`: required non-empty array (`1–12` unique clothing items) with canvas geometry:
    - `clothingItemId`: valid UUID.
    - `posX`: number `0–100`.
    - `posY`: number `0–100`.
    - `widthPct`: number `>0–100`.
    - `zIndex`: integer `0–1000`.

**Request:**
```json
{
  "name": "Campus Casual",
  "occasion": "casual",
  "season": "all_season",
  "gender": "unisex",
  "isFavourite": false,
  "notes": "Comfortable for studio days",
  "items": [
    {
      "clothingItemId": "c1111111-0000-4000-8000-000000000001",
      "posX": 12.5,
      "posY": 8.0,
      "widthPct": 32.0,
      "zIndex": 1
    },
    {
      "clothingItemId": "c1111111-0000-4000-8000-000000000002",
      "posX": 45.0,
      "posY": 38.0,
      "widthPct": 30.0,
      "zIndex": 2
    }
  ]
}
```
**Response (`201 Created`):** Returns the created outfit with its populated `items` array.

---

### `GET /api/v1/outfits/:id`
Retrieves a single outfit and its included clothing items with canvas coordinates.
- **Auth & Ownership:** Required (`id = :id AND user_id = req.user.id`).

---

### `PATCH /api/v1/outfits/:id`
Updates outfit metadata (`name`, `occasion`, `season`, `gender`, `isFavourite`, `notes`) and/or replaces its `items` array (`1–12` unique items; omitting `items` preserves existing items) inside a row-locked database transaction (re-verifying ownership of every `clothingItemId` and canvas coordinate bounds).
- **Auth & Ownership:** Required (`id = :id AND user_id = req.user.id`).
- **Response (`200 OK`):** Returns the updated outfit.

---

### `DELETE /api/v1/outfits/:id`
Deletes an outfit owned by the user (cascades to `outfit_items`; clothing items remain in the wardrobe).
- **Auth & Ownership:** Required (`id = :id AND user_id = req.user.id`).
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": { "message": "Outfit deleted." }
}
```

---

## 7. Assumptions, Deferred Features & Open Decisions

1. **Deferred to V2:** `SORT: MOST WORN` / wear-count tracking, `POST /auth/forgot-password` email recovery, and email-change verification flows.
2. **CSRF Header Strategy:** If deployed cross-origin (`SameSite=None`), `POST`/`PATCH`/`DELETE` routes will require a `X-CSRF-Token` header matching a readable CSRF cookie, or a dedicated `/api/v1/auth/csrf` endpoint.
3. **Dependent Outfit Behavior on `DELETE /clothing/:id`:** Resolved for V1 — returns `409 Conflict` (`CLOTHING_IN_USE`) when a clothing item is referenced by existing outfits in `outfit_items`.
