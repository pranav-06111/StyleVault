# StyleVault Render Backend Deployment Guide (Phase 10.4)

**Provider:** Render Free Web Service (`₹0/month`, no credit card required)
**Service Name:** `stylevault-backend` (`srv-dcmct87lot8c739d3a80`)
**Live HTTPS URL:** `https://pranav-06111-stylevault.onrender.com`
**Health Endpoint:** `https://pranav-06111-stylevault.onrender.com/api/v1/health`
**Region:** Singapore (paired with Neon `ap-southeast-1`)
**Deployed Commit:** `8362f0f` (`feat/render-backend-deployment`)
**Official Docs:** [render.com/docs/free](https://render.com/docs/free) · [render.com/docs/web-services](https://render.com/docs/web-services)

---

## 1. Render Service Configuration

- **Repository:** `pranav-06111/StyleVault`
- **Branch (initial deployment):** `feat/render-backend-deployment` *(switch to `main` in Render Settings after manual PR merge)*
- **Root Directory:** `backend`
- **Runtime:** `Node` (Node.js LTS 22+ / 24+)
- **Build Command:** `npm ci`
- **Start Command:** `npm start` (`node src/server.js`)
- **Instance Type:** `Free` (`512 MB RAM`, `0.1 CPU`, `750` free workspace hours/month)
- **Health Check Path:** `/api/v1/health`

---

## 2. Production Environment Variables (Render Dashboard)

Enter these in Render **Environment** (copy secret values from local `backend/.env.production.local`; **never** transfer `TEST_DATABASE_URL` or `DIRECT_DATABASE_URL` to the runtime service):

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Neon `stylevault-production` **pooled** (`-pooler`) URL |
| `JWT_ACCESS_SECRET` | 64-char random hex secret |
| `CLOUDINARY_CLOUD_NAME` | Your Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Your Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Your Cloudinary API secret |
| `CLOUDINARY_ASSET_PREFIX` | `stylevault/production` |
| `ALLOW_REGISTRATION` | `false` |
| `TRUST_PROXY` | `1` |
| `COOKIE_SAMESITE` | `lax` |
| `ALLOWED_ORIGINS` | Placeholder until Phase 10.5 Vercel URL (then exact `https://<app>.vercel.app`) |

---

## 3. Private Owner Provisioning (`npm run owner:provision`)

Run locally against `backend/.env.production.local` (never open public registration):
```bash
cd backend
npm run owner:provision
```
The CLI verifies `NODE_ENV=production`, displays sanitized DB identity, confirms `users` has `0` rows, prompts interactively with hidden password entry, hashes with `bcrypt`, and aborts if any user already exists.

---

## 4. Cold-Start, Proxy & Remaining Conditions
- **Render Free Spin-Down:** Spins down after 15 min idle (~1 min cold start on next request). Do not use artificial keep-alive pings.
- **Runtime vs. Migration Validation:** `parseEnv` requires only pooled `DATABASE_URL` at Express runtime (`DIRECT_DATABASE_URL` is enforced only in `migrate.js`).
- **Proxy Hop Verification:** `TRUST_PROXY=1` matches Render's single proxy for direct requests. Once Vercel sits in front (`Browser -> Vercel -> Render -> Express`), verify same-origin `/api/v1` rewrites, `Set-Cookie` forwarding, cookie persistence, CSRF header forwarding, IP spoofing prevention, `no-store` caching, and `5 MB` multipart uploads live in Phase 10.5/10.7.
- **Cloudinary Credential Rotation (Verified 2026-12-25):** Cloudinary API key and secret were rotated and updated in Render and local `.env` files (`api.ping(): ok`, signed upload/delivery `200`, unsigned/expired `401`, disposable asset deleted). Ensure the old exposed API key is disabled/deleted in Cloudinary Settings -> Access Keys.
- **Live Authentication Verification (2026-12-25):** Owner account provisioned via `npm run owner:provision`; `npm run auth:verify-live` passed all checks (`login`, `/auth/me`, `/dashboard`, `/clothing`, `/outfits`, `/auth/refresh`, `/auth/logout`, post-logout `401`), and `POST /api/v1/auth/register` remains `403 REGISTRATION_DISABLED`.
- **Post-Merge Branch Switch:** After merging the Phase 10.4 pull request into `main`, open Render Dashboard -> **Settings** -> **Build & Deploy** -> **Branch** and switch from `feat/render-backend-deployment` to `main`.
- **Rollback:** Use Render's **Manual Deploy -> Rollback to previous deploy** in the Render Dashboard.
