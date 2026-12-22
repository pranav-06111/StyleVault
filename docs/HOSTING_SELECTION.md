# StyleVault Hosting Selection, ₹0/Month Controls & Deployment Roadmap

**Approved Stack:** Vercel Hobby (Frontend + `/api/v1` proxy) · Render Free Web Service (Express API) · Neon Free (PostgreSQL) · Cloudinary Free (Authenticated Media) · GitHub Actions (Daily Cleanup)  
**Recurring Cost:** **₹0 / month** (Zero credit cards, zero paid add-ons, zero purchased domains)

---

## 1. Private V1 Registration Strategy

StyleVault V1 is for **private personal use**, and an unlisted URL alone is not sufficient access control:
1. **Recommended Server-Enforced Control (To Implement in Phase 10.4/10.6):** Add an `ALLOW_REGISTRATION` boolean env var (default `false` in production after initial setup) checked by `POST /api/v1/auth/register`.
2. **Bootstrap Flow:**
   - Deploy with `ALLOW_REGISTRATION=true` temporarily (or register via the live UI / API once).
   - Create your single owner account.
   - Immediately set `ALLOW_REGISTRATION=false` in Render and redeploy.
3. **Result:** Both proxied (`/api/v1/auth/register`) and direct (`https://<render>.onrender.com/api/v1/auth/register`) registration requests return `403 REGISTRATION_DISABLED`, while login, session refresh, and the approved Login/Register UI designs remain untouched (no hardcoded bootstrap secret in frontend code).

---

## 2. ₹0/Month Billing & Quota Protection Checklist

- **No Credit Cards:** Do not enter payment details on Vercel Hobby, Render Free, Neon Free, Cloudinary Free, or GitHub Free. Without a card, providers pause/suspend services on quota exhaustion instead of charging overages.
- **Selecting Free Plans:** Explicitly choose **Hobby** (Vercel), **Free** (Render Web Service, `plan: free`), **Free** (Neon), and **Free** (Cloudinary). Never provision a Render managed PostgreSQL DB (expires in 30 days).
- **Monitoring & Failure Behavior:**
  - *Render sleeps (15 min idle):* ~1 min wake-up delay on first request; no data loss (filesystem is ephemeral, all state is in Neon/Cloudinary).
  - *Neon unavailable / exhausted:* Health check returns `503 DATABASE_UNAVAILABLE`; resumes next cycle.
  - *Cloudinary credits exhausted:* Uploads/deliveries pause until rolling 30-day credits recover; existing DB records remain intact.
  - *GitHub Actions 60-day inactivity:* Re-enable the scheduled workflow in the GitHub Actions tab if no commits occur for 60 days.

---

## 3. Deployment Templates (`deploy/templates/`)

Templates are stored safely in `deploy/templates/` so they do not auto-trigger builds or cron jobs until activated:
- [vercel.json.example](file:///c:/Users/prana/OneDrive/Desktop/PRANAV!!/PROJECTS/StyleVault/deploy/templates/vercel.json.example) -> copy to `frontend/vercel.json` in Phase 10.5
- [render.yaml.example](file:///c:/Users/prana/OneDrive/Desktop/PRANAV!!/PROJECTS/StyleVault/deploy/templates/render.yaml.example) -> reference for Render Dashboard setup in Phase 10.4
- [cleanup-worker.yml.example](file:///c:/Users/prana/OneDrive/Desktop/PRANAV!!/PROJECTS/StyleVault/deploy/templates/cleanup-worker.yml.example) -> copy to `.github/workflows/media-cleanup.yml` in Phase 10.6
- [frontend.env.production.example](file:///c:/Users/prana/OneDrive/Desktop/PRANAV!!/PROJECTS/StyleVault/deploy/templates/frontend.env.production.example) & [backend.env.production.example](file:///c:/Users/prana/OneDrive/Desktop/PRANAV!!/PROJECTS/StyleVault/deploy/templates/backend.env.production.example)

---

## 4. Phase 10.3–10.8 Deployment Roadmap

| Phase | Scope | Key Actions, Validation & Rollback |
| --- | --- | --- |
| **10.3** | Production DB & Env Prep | Create Neon production project (matching Render region), generate 64-char `JWT_ACCESS_SECRET`, configure production Cloudinary cloud/folder, run `npm run migrate` & `migrate:status` via `DIRECT_DATABASE_URL`. *Rollback:* Neon branch snapshot. |
| **10.4** | Render Backend Deploy | Connect GitHub (`rootDir: backend`), set `plan: free`, `npm ci` / `npm start`, `/api/v1/health`, add `TRUST_PROXY_HOPS` + `ALLOW_REGISTRATION` support, set backend env vars. *Validate:* `GET /api/v1/health` returns `200`. *Rollback:* Render previous deploy. |
| **10.5** | Vercel Frontend Deploy | Connect GitHub (`rootDir: frontend`), activate `frontend/vercel.json`, set `VITE_API_BASE_URL=/api/v1`, deploy to `*.vercel.app`. *Validate:* SPA routes + `/api/v1/health` via Vercel + test 5 MB upload through rewrite. *Rollback:* Vercel instant rollback. |
| **10.6** | Security & Cleanup Worker | Register owner account, set `ALLOW_REGISTRATION=false`, update `ALLOWED_ORIGINS` to exact Vercel URL, activate `.github/workflows/media-cleanup.yml` with GitHub Secrets. *Validate:* `workflow_dispatch` manual run succeeds. |
| **10.7** | Live Full-Stack Verification | Verify auth cookies, CSRF, 5 MB upload, Studio/Lookbook, Cloudinary signed URL expiration, and cross-user isolation on live URLs. |
| **10.8** | Official V1.0.0 Release | Finalize `CHANGELOG.md`, create annotated `v1.0.0` Git tag, and publish GitHub Release. |
