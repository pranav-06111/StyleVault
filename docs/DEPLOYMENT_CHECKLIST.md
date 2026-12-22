# StyleVault Deployment Checklist (Phase 10 Preparation)

This checklist covers all prerequisites for deploying StyleVault V1 (PostgreSQL on Neon, Node.js/Express API on Render Free, React/Vite SPA on Vercel Hobby, Cloudinary authenticated media, and GitHub Actions cleanup). See [HOSTING_SELECTION.md](HOSTING_SELECTION.md), [DEPLOYMENT_ARCHITECTURE.md](DEPLOYMENT_ARCHITECTURE.md), and [FREE_TIER_LIMITS.md](FREE_TIER_LIMITS.md) for the approved ₹0/month hosting design.

---

## 1. Hosting & Infrastructure Prerequisites
- **Frontend:** Static hosting with SPA fallback (`/* -> /index.html` with HTTP 200), HTTPS enabled, and **same-origin** `/api/v1` proxy/rewrite so `HttpOnly` auth cookies and the JS-readable `csrf_token` cookie work reliably without third-party cookie blocking.
- **Backend:** Node.js 22+ / 24+ runtime with HTTPS termination and `app.set('trust proxy', 1)` enabled in production (`backend/src/app.js`). Validate `trust proxy = 1` against the actual hosting provider's proxy hop count during Phase 10.2.
- **Private Access Gate:** Because V1 is for private personal use, restrict registration (`POST /api/v1/auth/register`) and app access via reverse-proxy auth, Cloudflare Access, IP allowlist, or disabling open registration post-setup (an unlisted URL alone is insufficient).
- **Logging & Monitoring:** Configure production error logging, health check alerting, and uptime monitoring.
- **Database:** Neon PostgreSQL production database with separate pooled (`DATABASE_URL`) and direct (`DIRECT_DATABASE_URL`) connection strings (`sslmode=verify-full` or `sslmode=require`). Keep production isolated from development and test Neon branches.
- **Media Storage:** Cloudinary account configured for `authenticated` private image delivery (`private_download_url`).

---

## 2. Environment Variables

### Frontend (`frontend/.env` / Hosting Build Env)
- `VITE_API_BASE_URL=https://api.your-domain.com/api/v1`
- Confirm **no** database URLs, JWT secrets, or Cloudinary API secrets are prefixed with `VITE_`.

### Backend (`backend/.env` / Hosting Secrets)
- `NODE_ENV=production`
- `PORT=5000` (or platform-injected port)
- `ALLOWED_ORIGINS=https://your-frontend-domain.com` (exact origin, no trailing slash, comma-separated if multiple)
- `JSON_BODY_LIMIT=100kb`
- `DATABASE_URL` (Neon pooled connection string)
- `DIRECT_DATABASE_URL` (Neon direct connection string for migrations)
- `JWT_ACCESS_SECRET` (cryptographically random >= 64 hex chars)
- `JWT_ACCESS_EXPIRES_IN=15m`
- `JWT_REFRESH_EXPIRES_DAYS=7`
- `JWT_ISSUER=stylevault-api`
- `JWT_AUDIENCE=stylevault-client`
- `BCRYPT_COST=12`
- `COOKIE_SAMESITE=none` (required if frontend and backend are on different domains; `lax` if same-site) with `Secure=true` over HTTPS
- `AUTH_RATE_LIMIT_WINDOW_MS=900000`
- `AUTH_RATE_LIMIT_MAX=10`
- `UPLOAD_RATE_LIMIT_MAX=60`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `MAX_IMAGE_SIZE_MB=5`
- `CLOUDINARY_SIGNED_URL_TTL_SECONDS=900`

---

## 3. Database Migrations & Cleanup Worker
1. Run migrations against `DIRECT_DATABASE_URL`:
   ```bash
   cd backend
   npm run migrate:up
   npm run migrate:status
   ```
   Verify all 4 migrations (`001_initial_schema.sql` through `004_harden_media_cleanup_queue.sql`) report `APPLIED`.
2. Schedule or run the standalone media cleanup worker (`npm run worker:cleanup -- --once` on a cron schedule, e.g. every 5–15 minutes) to delete queued stale Cloudinary assets with exponential backoff.

---

## 4. Build & Smoke-Testing Checklist
1. Build frontend production bundle:
   ```bash
   cd frontend
   npm ci
   npm run build
   ```
2. Verify `GET https://api.your-domain.com/api/v1/health` returns HTTP `200` with `database: "connected"`.
3. Verify `https://your-frontend-domain.com/__showcase` and `/__*preview` routes return the 404 page in production.
4. Smoke test registration, login, clothing upload (Cloudinary signed URL load), outfit creation in Studio, Lookbook collage rendering, profile update, and logout.

---

## 5. Rollback Considerations & Public-Launch Prerequisites
- **Rollback:** Keep previous frontend static build artifacts and previous backend container/release tagged; avoid destructive schema drops without backups.
- **Private Personal-Use Readiness:** Ready after Phase 10 environment provisioning.
- **Public Production Launch Blockers (Deferred to V2):** Self-service forgotten-password recovery, email address verification delivery, account data export, permanent account deletion, and published Terms/Privacy legal pages.
