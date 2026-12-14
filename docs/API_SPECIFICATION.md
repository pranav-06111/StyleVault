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
  - `password`: required string, min 8 chars (max 72 bytes for bcrypt).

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
Updates permitted personal details for the authenticated user (FR16).
- **Auth & Ownership:** Required (`req.user.id` only)
- **Validation:** `name` (optional, 2–100 chars). *(Email/password change flows can be added separately with current-password verification.)*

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

### `GET /api/v1/dashboard`
Returns wardrobe summary counts, category breakdown, recently added clothing items, and recent saved outfits (FR13, FR14, FR15).
- **Auth & Ownership:** Required (`user_id = req.user.id`)
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "stats": {
      "totalClothingItems": 18,
      "totalOutfits": 5,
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
        "imageUrl": "https://res.cloudinary.com/.../signed-url",
        "createdAt": "2026-12-15T00:10:00.000Z"
      }
    ],
    "recentOutfits": [
      {
        "id": "f9999999-0000-4000-8000-000000000001",
        "name": "Campus Casual",
        "occasion": "casual",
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
  - `search` (string, optional): case-insensitive partial match on `name` (and optionally `notes`).
  - `category` (string, optional): e.g., `tops`, `bottoms`, `outerwear`, `footwear`, `accessories`, `dresses`.
  - `color` (string, optional): filter by colour.
  - `fit` (string, optional): filter by fit.
  - `page` (int, default `1`, min `1`).
  - `limit` (int, default `12`, min `1`, max `50`).
  - `sort` (enum: `newest` | `oldest` | `name_asc`, default `newest`).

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
Uploads a clothing image and saves metadata.
- **Auth & Ownership:** Required (`user_id = req.user.id`)
- **Content-Type:** `multipart/form-data`
- **Validation:**
  - `image`: required file (`jpeg`, `png`, `webp`, max 5 MB).
  - `name`: required string, 1–120 chars.
  - `category`: required allowed category.
  - `color`: required string, 1–50 chars.
  - `fit`: required allowed fit (`slim`, `regular`, `relaxed`, `oversized`).
  - `notes`: optional string, max 500 chars.

**Response (`201 Created`):** Returns the created clothing item with signed `imageUrl`.

---

### `GET /api/v1/clothing/:id`
Retrieves a single clothing item owned by the user.
- **Auth & Ownership:** Required (`id = :id AND user_id = req.user.id`).
- **Validation:** `:id` must be a valid UUID (`400` if malformed, `404` if not found or owned by another user).

---

### `PATCH /api/v1/clothing/:id`
Updates clothing metadata and/or replaces the image.
- **Auth & Ownership:** Required (`id = :id AND user_id = req.user.id`).
- **Validation:** At least one updatable field (`name`, `category`, `color`, `fit`, `notes`, or `image`) must be provided.
- **Response (`200 OK`):** Returns updated clothing item.

---

### `DELETE /api/v1/clothing/:id`
Deletes a clothing item owned by the user, cascades removal from `outfit_items`, and deletes the asset from Cloudinary.
- **Auth & Ownership:** Required (`id = :id AND user_id = req.user.id`).
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": { "message": "Clothing item deleted." }
}
```

---

## 6. Outfit Endpoints (FR09–FR12, FR15)

### `GET /api/v1/outfits`
Lists the authenticated user's saved outfits with search, occasion filtering, and pagination.
- **Auth & Ownership:** Required (`user_id = req.user.id`).
- **Query Parameters:** `search` (string), `occasion` (string), `page` (default `1`), `limit` (default `12`, max `50`), `sort` (`newest` | `oldest` | `name_asc`).

**Response (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": "f9999999-0000-4000-8000-000000000001",
      "name": "Campus Casual",
      "occasion": "casual",
      "notes": "Comfortable for studio days",
      "items": [
        {
          "id": "c1111111-0000-4000-8000-000000000001",
          "name": "Ivory Cotton Tee",
          "category": "tops",
          "color": "ivory",
          "imageUrl": "https://res.cloudinary.com/.../signed-url"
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
Creates a new outfit from the user's own clothing items.
- **Auth & Ownership:** Required. Every UUID in `clothingItemIds` must belong to `req.user.id`; otherwise the request fails (`400` or `404`) and nothing is saved.
- **Validation:**
  - `name`: required string, 1–120 chars.
  - `occasion`: required allowed occasion (`casual`, `work`, `formal`, `evening`, `athletic`).
  - `notes`: optional string, max 500 chars.
  - `clothingItemIds`: required non-empty array of unique valid UUIDs.

**Request:**
```json
{
  "name": "Campus Casual",
  "occasion": "casual",
  "notes": "Comfortable for studio days",
  "clothingItemIds": [
    "c1111111-0000-4000-8000-000000000001",
    "c1111111-0000-4000-8000-000000000002"
  ]
}
```
**Response (`201 Created`):** Returns the created outfit with its populated `items` array.

---

### `GET /api/v1/outfits/:id`
Retrieves a single outfit and its included clothing items.
- **Auth & Ownership:** Required (`id = :id AND user_id = req.user.id`).

---

### `PATCH /api/v1/outfits/:id`
Updates outfit metadata (`name`, `occasion`, `notes`) and/or replaces its `clothingItemIds` inside a database transaction (re-verifying ownership of every `clothingItemId`).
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

## 7. Assumptions & Unresolved Design Decisions

1. **CSRF Header Strategy:** If deployed cross-origin (`SameSite=None`), `POST`/`PATCH`/`DELETE` routes will require a `X-CSRF-Token` header matching a readable CSRF cookie, or a dedicated `/api/v1/auth/csrf` endpoint.
2. **Dependent Outfit Behavior on `DELETE /clothing/:id`:** Decide whether to return `409 Conflict` with affected outfit names unless `?force=true` is passed, or cascade-delete immediately and show a UI confirmation modal beforehand.
3. **Email & Password Updates (FR16):** `PATCH /users/me` currently scopes to `name`; changing `email` or `password` should be a separate endpoint requiring `currentPassword` verification and revoking other active `sessions`.
