# StyleVault Production Database & Media Setup (Phase 10.3)

**Verification Date:** 2026-12-24  
**Neon Project:** `stylevault-production` (Free Plan, `₹0/month`)  
**Region:** `AWS Asia Pacific (Singapore)` (`ap-southeast-1`)  
**PostgreSQL Version:** `18.7`

---

## 1. Environment Isolation

| Environment | Database | Cloudinary Namespace | Status |
| --- | --- | --- | --- |
| **Development** | Existing Neon dev DB | `stylevault/development/users/<userId>/` (+ read/delete support for legacy `stylevault/users/`) | Active |
| **Test** | Isolated `TEST_DATABASE_URL` | `stylevault/test/users/<userId>/` | Active |
| **Production** | `stylevault-production` (`ap-southeast-1`) | `stylevault/production/users/<userId>/` | Migrated (`0` rows) |

- **Pooled vs. Direct Connections:**
  - `DATABASE_URL` (`-pooler` endpoint, `sslmode=require`) is used by the Express API runtime (`pg.Pool`, `DB_POOL_MAX=10`, `DB_IDLE_TIMEOUT_MS=30000`, `DB_CONNECTION_TIMEOUT_MS=15000`).
  - `DIRECT_DATABASE_URL` (non-pooled endpoint, `sslmode=require`) is used for `npm run migrate` / `migrate:status` and PostgreSQL advisory locks.
- **Migration Status (Verified):** All 4 migrations (`001_initial_schema.sql` through `004_harden_media_cleanup_queue.sql`) applied cleanly; `9` tables, `8` foreign keys, `27` indexes, `0` user/wardrobe rows.

---

## 2. Shared Cloudinary Free Configuration & Limitations

- **Observed Account Baseline (2026-12-24):** Free Plan, **1** product environment permitted, **0.20 / 25** credits consumed, **\$0** displayed monthly bill.
- **Namespace Isolation (`CLOUDINARY_ASSET_PREFIX`):**
  - `NODE_ENV=production` defaults to `stylevault/production`; `development` defaults to `stylevault/development`; `test` defaults to `stylevault/test`.
  - `assertValidDeletionNamespace` in `backend/src/services/media.service.js` blocks deletion and cleanup-worker calls targeting any other environment's prefix (including partial-prefix spoofing and `..` traversal).
  - **Shared-Credential Limitation:** Because Cloudinary Free allows only one product environment, `development`, `test`, and `production` share the same API key/secret. Application-level namespace enforcement prevents accidental cross-environment deletion, though a compromised key would still span the shared Cloudinary account.
  - **Legacy Dev Assets:** Existing dev garments under `stylevault/users/...` remain accessible and deletable in `development` mode only; `production` strictly rejects `stylevault/users/...`.

---

## 3. Secret Hygiene & OneDrive Risk

- `backend/.env.production.local` is ignored by `.gitignore` (`.env.*.local`), and holds the production `DATABASE_URL`, `DIRECT_DATABASE_URL`, `JWT_ACCESS_SECRET` (64-char random hex), and Cloudinary credentials.
- **OneDrive Sync Caution:** Because the workspace sits inside OneDrive, local `.env.production.local` files may sync to your personal OneDrive cloud. Once you enter these secrets into Render Dashboard and GitHub Secrets in Phases 10.4/10.6, store a copy in a dedicated password manager and remove `backend/.env.production.local` from OneDrive-synced disk.

---

## 4. Backup & Recovery Plan (Neon Free)

- **Provider Limits:** Neon Free provides point-in-time history within free-tier retention windows and up to `10` branches per project, without automated external S3 backups.
- **Manual Logical Backup (`pg_dump`):** Run `pg_dump "$DIRECT_DATABASE_URL" --format=custom --file=stylevault_prod_YYYYMMDD.dump` locally (never commit `.dump` files to Git).
- **Migration Failure Recovery:** Each migration runs inside a transaction (`BEGIN`/`COMMIT`/`ROLLBACK`) protected by `pg_advisory_lock`. Failed migrations roll back automatically; inspect `schema_migrations` before retrying.
- **Restore Verification:** Test restores against a temporary Neon branch before touching `stylevault-production`.

---

## 5. Private Owner Account Initialization Plan (Phase 10.4)

- Production public registration must **fail closed** (`ALLOW_REGISTRATION=false` by default in production).
- During Phase 10.4, use a controlled one-time CLI/setup mechanism (hashing with existing `bcrypt` policy) or a strictly gated temporary setup step—never expose open public registration on the internet.
