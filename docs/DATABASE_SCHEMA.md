# StyleVault — PostgreSQL Database Schema

**Version:** 1.0 | **Phase:** 2 — System Architecture & Database Design  
**Related Documents:** [PRD.md](./PRD.md) | [ARCHITECTURE.md](./ARCHITECTURE.md) | [API_SPECIFICATION.md](./API_SPECIFICATION.md)

---

## 1. Design Principles

- **PostgreSQL** (v15+ recommended) accessed via `node-postgres` (`pg`) using parameterized SQL queries.
- **UUID Primary Keys:** Every entity table uses `UUID` (`DEFAULT gen_random_uuid()`) instead of sequential integers (`1, 2, 3...`) so resource IDs cannot be guessed or enumerated.
- **Timestamps with Time Zone:** All timestamps use `TIMESTAMPTZ` stored in UTC.
- **Strict Ownership:** Every user-owned resource (`clothing_items`, `outfits`, `sessions`) carries a `user_id` foreign key referencing `users(id)`.
- **V1 Scope Only:** No tables for public profiles, followers, likes, community feeds, or admin moderation (deferred to V2/V3 per the PRD).

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ CLOTHING_ITEMS : "owns (1:N)"
    USERS ||--o{ OUTFITS : "creates (1:N)"
    USERS ||--o{ SESSIONS : "has (1:N)"
    OUTFITS ||--o{ OUTFIT_ITEMS : "contains"
    CLOTHING_ITEMS ||--o{ OUTFIT_ITEMS : "included in"

    USERS {
        uuid id PK
        varchar name
        varchar email UK
        text password_hash
        timestamptz created_at
        timestamptz updated_at
    }

    CLOTHING_ITEMS {
        uuid id PK
        uuid user_id FK
        varchar name
        varchar category
        varchar color
        varchar fit
        text notes
        varchar image_public_id
        timestamptz created_at
        timestamptz updated_at
    }

    OUTFITS {
        uuid id PK
        uuid user_id FK
        varchar name
        varchar occasion
        text notes
        timestamptz created_at
        timestamptz updated_at
    }

    OUTFIT_ITEMS {
        uuid outfit_id PK,FK
        uuid clothing_item_id PK,FK
        timestamptz added_at
    }

    SESSIONS {
        uuid id PK
        uuid user_id FK
        varchar refresh_token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
        text user_agent
        inet ip_address
        timestamptz created_at
    }
```

### Relationship Summary
- **`users` → `clothing_items` (One-to-Many):** One user owns zero or more clothing items.
- **`users` → `outfits` (One-to-Many):** One user creates zero or more outfits.
- **`users` → `sessions` (One-to-Many):** One user can have multiple active/historical login sessions (e.g., laptop + phone).
- **`outfits` ↔ `clothing_items` (Many-to-Many via `outfit_items`):** One outfit contains one or more clothing items, and a single clothing item (e.g., white sneakers) can appear in many outfits.

---

## 3. Core Tables

### 3.1 `users`
Stores registered StyleVault accounts.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique user identifier. |
| `name` | `VARCHAR(100)` | `NOT NULL` | User's display name. |
| `email` | `VARCHAR(255)` | `NOT NULL UNIQUE` | Login email (stored lowercase + trimmed). |
| `password_hash` | `TEXT` | `NOT NULL` | `bcrypt` hash of the user's password. Never returned by API. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Account creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Last profile update timestamp. |

---

### 3.2 `clothing_items`
Stores individual wardrobe pieces uploaded by a user.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique clothing item identifier. |
| `user_id` | `UUID` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | Owner of the clothing item. |
| `name` | `VARCHAR(120)` | `NOT NULL` | Item title (e.g., `"Olive Linen Overshirt"`). |
| `category` | `VARCHAR(50)` | `NOT NULL` | Clothing category (e.g., `tops`, `bottoms`, `outerwear`, `footwear`, `accessories`, `dresses`). |
| `color` | `VARCHAR(50)` | `NOT NULL` | Primary colour (e.g., `olive`, `ivory`, `charcoal`). |
| `fit` | `VARCHAR(50)` | `NOT NULL` | Fit style (e.g., `slim`, `regular`, `relaxed`, `oversized`). |
| `notes` | `TEXT` | `NULL` | Optional personal notes (fabric, care, styling tips). |
| `image_public_id` | `VARCHAR(255)` | `NOT NULL` | Cloudinary `public_id` for authenticated image delivery and cleanup. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Upload timestamp. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Last edit timestamp. |

---

### 3.3 `outfits`
Stores named outfit combinations categorized by occasion.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique outfit identifier. |
| `user_id` | `UUID` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | Owner of the outfit. |
| `name` | `VARCHAR(120)` | `NOT NULL` | Outfit name (e.g., `"Coffee & Gallery"`). |
| `occasion` | `VARCHAR(60)` | `NOT NULL` | Occasion tag (e.g., `casual`, `work`, `formal`, `evening`, `athletic`). |
| `notes` | `TEXT` | `NULL` | Optional styling notes. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Last edit timestamp. |

---

### 3.4 `outfit_items`
Join table resolving the many-to-many relationship between `outfits` and `clothing_items`.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `outfit_id` | `UUID` | `NOT NULL REFERENCES outfits(id) ON DELETE CASCADE` | Reference to the parent outfit. |
| `clothing_item_id` | `UUID` | `NOT NULL REFERENCES clothing_items(id) ON DELETE CASCADE` | Reference to an included clothing item. |
| `added_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | When the item was added to the outfit. |

- **Composite Primary Key:** `PRIMARY KEY (outfit_id, clothing_item_id)` — prevents the exact same clothing item from being added twice to the same outfit, and automatically indexes `(outfit_id, clothing_item_id)`.

---

### 3.5 `sessions`
Stores hashed refresh tokens for persistent sessions, token rotation, and revocation.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique session identifier. |
| `user_id` | `UUID` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | User who owns this session. |
| `refresh_token_hash` | `VARCHAR(64)` | `NOT NULL UNIQUE` | SHA-256 hex digest of the refresh token. Raw token is never stored. |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` | Expiration timestamp for the refresh token. |
| `revoked_at` | `TIMESTAMPTZ` | `NULL` | Timestamp when rotated or logged out; `NULL` means active. |
| `user_agent` | `TEXT` | `NULL` | Optional browser/device info for debugging or future session list. |
| `ip_address` | `INET` | `NULL` | Optional client IP at session creation. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Session creation timestamp. |

> **Why store `refresh_token_hash` instead of the raw token?**  
> If someone gains read access to the database, they cannot use a SHA-256 hash to impersonate a user, just as `bcrypt` protects passwords.

---

## 4. Recommended Indexes

| Table | Index | Purpose |
|---|---|---|
| `users` | `UNIQUE (email)` (or `UNIQUE INDEX` on `LOWER(email)`) | Fast login lookup and case-insensitive uniqueness. |
| `clothing_items` | `idx_clothing_user_created` on `(user_id, created_at DESC)` | Fast wardrobe listing & dashboard "recent clothing" queries. |
| `clothing_items` | `idx_clothing_user_cat_color` on `(user_id, category, color)` | Speeds up category and colour filtering (FR08). |
| `outfits` | `idx_outfits_user_occasion` on `(user_id, occasion, created_at DESC)` | Fast outfit listing and occasion filtering (FR11, FR15). |
| `outfit_items` | `idx_outfit_items_clothing` on `(clothing_item_id)` | Speeds up finding which outfits use a given clothing item (e.g., before deletion). |
| `sessions` | `idx_sessions_user_active` on `(user_id) WHERE revoked_at IS NULL` | Fast lookup/revocation of active sessions during reuse detection. |

*(Note: `outfit_items` already has a B-tree index on `(outfit_id, clothing_item_id)` from its composite primary key, and `sessions.refresh_token_hash` has a unique index from its `UNIQUE` constraint.)*

---

## 5. Referential Integrity, Deletion & Ownership Rules

### Deletion Behavior
1. **Deleting a `user`:** `ON DELETE CASCADE` removes all their `clothing_items`, `outfits`, `outfit_items`, and `sessions`. Before deleting the user, the service fetches all their `image_public_id` values so Cloudinary assets can also be deleted.
2. **Deleting an `outfit`:** `ON DELETE CASCADE` removes its rows in `outfit_items`. The underlying `clothing_items` are **not** deleted.
3. **Deleting a `clothing_item` (FR07):** `ON DELETE CASCADE` removes its rows in `outfit_items` so no broken references remain.
   - *Design note:* If removing the item leaves an outfit with `0` items, the API should either notify the user beforehand, allow empty outfits, or auto-delete empty outfits (see Section 8).

### Preventing Cross-User Outfit Contamination
How do we guarantee User A cannot add User B's `clothing_item_id` into User A's outfit?
1. **Service-Layer Enforcement (Required):** Inside `outfit.service.js`, before inserting into `outfit_items`, query:
   ```sql
   SELECT id FROM clothing_items
   WHERE id = ANY($1::uuid[]) AND user_id = $2;
   ```
   If the returned row count does not equal the number of unique `clothing_item_id`s submitted, abort the transaction and return `403` / `404` / `400`.
2. **Optional Database Defense-in-Depth:** PostgreSQL also supports composite foreign keys `(outfit_id, user_id)` and `(clothing_item_id, user_id)` on `outfit_items` referencing unique `(id, user_id)` constraints on `outfits` and `clothing_items`. This makes cross-user linking impossible even at the SQL level.

---

## 6. Image Storage & Cleanup Strategy

- **Why store `image_public_id` instead of a static URL?**
  - Private/authenticated Cloudinary images require **signed URLs** that expire after a short window (e.g., 15–60 minutes). Storing `image_public_id` (e.g., `stylevault/users/<user_id>/<uuid>`) lets the backend generate fresh signed URLs on demand after verifying ownership.
- **Cleanup Strategy:**
  - **On Upload Failure:** If uploading to Cloudinary succeeds but the PostgreSQL `INSERT` fails, the service catches the error and calls `cloudinary.uploader.destroy(publicId)` so no orphaned file remains.
  - **On Item Delete / Image Replace:** Commit the database change first (or capture `old_public_id`), then delete the old asset from Cloudinary. If Cloudinary deletion fails, log the `public_id` for retry/cleanup rather than rolling back a valid user deletion.

---

## 7. Example Records (Beginner Walkthrough)

### `users`
| id | name | email | password_hash |
|---|---|---|---|
| `a1b2...0001` | `Aanya` | `aanya@example.com` | `$2b$12$...` |

### `clothing_items` (owned by Aanya `a1b2...0001`)
| id | user_id | name | category | color | fit | image_public_id |
|---|---|---|---|---|---|---|
| `c111...0001` | `a1b2...0001` | `Ivory Cotton Tee` | `tops` | `ivory` | `regular` | `stylevault/a1b2...0001/tee` |
| `c111...0002` | `a1b2...0001` | `Olive Chino Trousers` | `bottoms` | `olive` | `relaxed` | `stylevault/a1b2...0001/chino` |

### `outfits` (owned by Aanya `a1b2...0001`)
| id | user_id | name | occasion |
|---|---|---|---|
| `f999...0001` | `a1b2...0001` | `Campus Casual` | `casual` |

### `outfit_items` (links `Campus Casual` to both clothing items)
| outfit_id | clothing_item_id |
|---|---|
| `f999...0001` | `c111...0001` |
| `f999...0001` | `c111...0002` |

---

## 8. Assumptions & Unresolved Design Decisions

1. **Empty Outfits After Clothing Deletion:** Decide whether deleting the last clothing item in an outfit leaves an empty outfit (`0` items), auto-deletes the outfit, or warns the user with a confirmation step (`?force=true`).
2. **Controlled Vocabularies vs. Free Text:** Decide whether `category`, `fit`, and `occasion` are enforced via PostgreSQL `CHECK` constraints / `ENUM`s or validated in the backend service layer (service-layer validation is easier to evolve during MVP).
3. **Minimum Items per Outfit:** Assumed an outfit requires at least `1` (or `2`) clothing items on creation; finalize exact minimum in implementation.
4. **Expired Session Pruning:** Old revoked/expired rows in `sessions` should periodically be cleaned up (e.g., scheduled job or cleanup query) so the table does not grow unbounded.
