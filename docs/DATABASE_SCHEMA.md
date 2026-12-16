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
    USERS ||--o{ TAGS : "defines (1:N)"
    USERS ||--o{ OUTFITS : "creates (1:N)"
    USERS ||--o{ SESSIONS : "has (1:N)"
    CLOTHING_ITEMS ||--o{ CLOTHING_ITEM_TAGS : "tagged with"
    TAGS ||--o{ CLOTHING_ITEM_TAGS : "applied to"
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
        varchar brand
        varchar gender
        varchar season
        boolean is_favourite
        text notes
        varchar image_public_id
        timestamptz created_at
        timestamptz updated_at
    }

    TAGS {
        uuid id PK
        uuid user_id FK
        varchar name
        timestamptz created_at
    }

    CLOTHING_ITEM_TAGS {
        uuid clothing_item_id PK,FK
        uuid tag_id PK,FK
        timestamptz created_at
    }

    OUTFITS {
        uuid id PK
        uuid user_id FK
        varchar name
        varchar occasion
        varchar season
        varchar gender
        boolean is_favourite
        text notes
        timestamptz created_at
        timestamptz updated_at
    }

    OUTFIT_ITEMS {
        uuid outfit_id PK,FK
        uuid clothing_item_id PK,FK
        numeric pos_x
        numeric pos_y
        numeric width_pct
        integer z_index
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
- **`users` → `tags` (One-to-Many):** Each user maintains their own private tag vocabulary (`UNIQUE (user_id, name)`).
- **`clothing_items` ↔ `tags` (Many-to-Many via `clothing_item_tags`):** A clothing item can have many tags, and a tag can apply to many clothing items.
- **`users` → `outfits` (One-to-Many):** One user creates zero or more outfits.
- **`users` → `sessions` (One-to-Many):** One user can have multiple active/historical login sessions (e.g., laptop + phone).
- **`outfits` ↔ `clothing_items` (Many-to-Many via `outfit_items`):** One outfit contains one or more clothing items (with persistent canvas coordinates), and a single clothing item can appear in many outfits.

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
| `name` | `VARCHAR(120)` | `NOT NULL` | Item title (e.g., `"Wool Trench 01"`). |
| `category` | `VARCHAR(50)` | `NOT NULL` | One of: `tops`, `bottoms`, `outerwear`, `dresses`, `ethnic_wear`, `footwear`, `accessories`. |
| `color` | `VARCHAR(50)` | `NOT NULL` | Primary colour (e.g., `black`, `charcoal`, `stone`, `ivory`, `white`). |
| `fit` | `VARCHAR(50)` | `NOT NULL` | One of: `slim`, `regular`, `tailored`, `relaxed`, `oversized`, `draped`, `cropped`. |
| `brand` | `VARCHAR(100)` | `NULL` | Optional brand or maker name. |
| `gender` | `VARCHAR(30)` | `NULL` | Optional gender/silhouette metadata (`unisex`, `womens`, `mens`) without restrictive styling rules. |
| `season` | `VARCHAR(30)` | `NOT NULL DEFAULT 'all_season'` | One of: `all_season`, `autumn_winter`, `spring_summer`. |
| `is_favourite` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Marks core essential / favourite wardrobe pieces. |
| `notes` | `TEXT` | `NULL` | Optional personal notes (fabric, care, styling tips). |
| `image_public_id` | `VARCHAR(255)` | `NOT NULL` | Cloudinary `public_id` for authenticated image delivery and cleanup. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Upload timestamp. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Last edit timestamp. |

---

### 3.3 `tags` & `clothing_item_tags`
Normalized relational tables for user-scoped clothing tags.

**`tags`**

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique tag identifier. |
| `user_id` | `UUID` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | Owner of the tag (isolates tags per user). |
| `name` | `VARCHAR(50)` | `NOT NULL` | Normalized lowercase tag name (e.g., `layering`). |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Creation timestamp. |

- **Unique Constraint:** `UNIQUE (user_id, name)` prevents duplicate tags for the same user while allowing different users to share the same tag word privately.

**`clothing_item_tags`**

| Column | Type | Constraints | Description |
|---|---|---|---|
| `clothing_item_id` | `UUID` | `NOT NULL` | Tagged clothing item (`FK (clothing_item_id, user_id) -> clothing_items(id, user_id) ON DELETE CASCADE`). |
| `tag_id` | `UUID` | `NOT NULL` | Applied tag (`FK (tag_id, user_id) -> tags(id, user_id) ON DELETE CASCADE`). |
| `user_id` | `UUID` | `NOT NULL` | Owning user enforcing same-user item-to-tag integrity (`002_enforce_resource_ownership.sql`). |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Association timestamp. |

- **Composite Primary Key:** `PRIMARY KEY (clothing_item_id, tag_id)`.

---

### 3.4 `outfits`
Stores named outfit combinations categorized by occasion and season.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique outfit identifier. |
| `user_id` | `UUID` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | Owner of the outfit. |
| `name` | `VARCHAR(120)` | `NOT NULL` | Outfit name (e.g., `"City Uniform 04"`). |
| `occasion` | `VARCHAR(60)` | `NOT NULL` | One of: `casual`, `everyday`, `formal`, `work`, `streetwear`, `occasionwear`, `ethnic_wear`, `gallery`, `travel`. |
| `season` | `VARCHAR(30)` | `NOT NULL DEFAULT 'all_season'` | One of: `all_season`, `autumn_winter`, `spring_summer`. |
| `gender` | `VARCHAR(30)` | `NULL` | Optional gender/silhouette metadata (`unisex`, `womens`, `mens`). |
| `is_favourite` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Marks favourite lookbook outfits. |
| `notes` | `TEXT` | `NULL` | Optional styling notes. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Last edit timestamp. |

---

### 3.5 `outfit_items`
Join table resolving the many-to-many relationship between `outfits` and `clothing_items`, including responsive 2D canvas coordinates.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `outfit_id` | `UUID` | `NOT NULL` | Reference to parent outfit (`FK (outfit_id, user_id) -> outfits(id, user_id) ON DELETE CASCADE`). |
| `clothing_item_id` | `UUID` | `NOT NULL` | Reference to clothing item (`FK (clothing_item_id, user_id) -> clothing_items(id, user_id) ON DELETE CASCADE`). |
| `user_id` | `UUID` | `NOT NULL` | Owning user enforcing same-user outfit-to-clothing integrity (`002_enforce_resource_ownership.sql`). |
| `pos_x` | `NUMERIC(5,2)` | `NOT NULL DEFAULT 0 CHECK (pos_x >= 0 AND pos_x <= 100)` | Horizontal canvas position as a percentage (`0–100%`). |
| `pos_y` | `NUMERIC(5,2)` | `NOT NULL DEFAULT 0 CHECK (pos_y >= 0 AND pos_y <= 100)` | Vertical canvas position as a percentage (`0–100%`). |
| `width_pct` | `NUMERIC(5,2)` | `NOT NULL DEFAULT 25 CHECK (width_pct > 0 AND width_pct <= 100)` | Item width as a percentage of canvas width (`>0–100%`). |
| `z_index` | `INTEGER` | `NOT NULL DEFAULT 1 CHECK (z_index >= 0 AND z_index <= 1000)` | Layer stacking order on the canvas. |
| `added_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | When the item was added to the outfit. |

- **Composite Primary Key:** `PRIMARY KEY (outfit_id, clothing_item_id)` — prevents the exact same clothing item from being added twice to the same outfit, and automatically indexes `(outfit_id, clothing_item_id)`.
- **Responsive Coordinate Strategy:** Storing `pos_x`, `pos_y`, and `width_pct` as percentages of the canvas container ensures compositions scale proportionally across desktop, tablet, and mobile viewports instead of breaking with fixed pixel offsets.

---

### 3.6 `sessions`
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
| `clothing_items` | `idx_clothing_user_filters` on `(user_id, category, color, season, is_favourite)` | Speeds up category, colour, season, and favourite filtering (FR08). |
| `tags` | `UNIQUE (user_id, name)` | Fast tag lookup and private per-user uniqueness. |
| `clothing_item_tags` | `idx_item_tags_tag` on `(tag_id)` | Fast lookup of all clothing items carrying a given tag. |
| `outfits` | `idx_outfits_user_filters` on `(user_id, occasion, season, is_favourite, created_at DESC)` | Fast outfit listing and occasion/season/favourite filtering (FR11, FR15). |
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
  - **On Item Delete / Image Replace:** Commit the database change first (or capture `old_public_id`), then delete the old asset from Cloudinary. If Cloudinary deletion fails, persist the orphaned `public_id` in `media_cleanup_queue` (added in `003_media_cleanup_queue.sql`) for retryable cleanup rather than silently losing track of it or rolling back a valid user operation.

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

## 8. Assumptions, Deferred Features & Open Decisions

- **Deferred to V2:** `wear_count` tracking and most-worn sorting (no `wear_count` column in V1), forgot-password / email recovery tokens, and social/community tables.
- **Empty Outfits After Clothing Deletion:** Resolved for V1 at the API layer — `DELETE /api/v1/clothing/:id` checks `outfit_items` and returns `409 Conflict` (`CLOTHING_IN_USE`) before deleting a referenced item, while preserving `ON DELETE CASCADE` on `outfit_items` for user-account cascades.
- **Controlled Vocabularies vs. DB Enums:** Enforcing `category`, `fit`, `season`, `gender`, and `occasion` in the backend validation layer (with optional `CHECK` constraints) is easier to evolve during MVP than PostgreSQL `ENUM` types.
- **Expired Session Pruning:** Old revoked/expired rows in `sessions` should periodically be cleaned up so the table does not grow unbounded.
