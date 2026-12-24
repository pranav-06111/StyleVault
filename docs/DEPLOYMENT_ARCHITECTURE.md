# StyleVault Deployment Architecture (Phase 10.2)

This document defines the ₹0/month hosting architecture connecting **Vercel Hobby**, **Render Free Web Service**, **Neon Free PostgreSQL**, **Cloudinary Free**, and **GitHub Actions**.

---

## 1. Architecture Diagram

```mermaid
flowchart LR
  Browser["User Browser (SPA + HttpOnly Cookies + csrf_token)"]
  Vercel["Vercel Hobby (React/Vite Static + /api/v1 Rewrite Proxy)"]
  Render["Render Free Web Service (Node.js + Express API)"]
  Neon["Neon Free PostgreSQL (Primary DB + media_cleanup_queue)"]
  Cloudinary["Cloudinary Free (Authenticated Private Media)"]
  GHA["GitHub Actions (Daily Scheduled Cleanup Worker)"]

  Browser -->|"HTTPS static assets & /api/v1/*"| Vercel
  Vercel -->|"External Rewrite /api/v1/* -> Render"| Render
  Render -->|"TLS pg Pool (DATABASE_URL)"| Neon
  Render -->|"Upload + private_download_url"| Cloudinary
  Browser -->|"Signed HTTPS imageUrl"| Cloudinary
  GHA -->|"npm run worker:cleanup -- --once"| Neon
  GHA -->|"Delete stale authenticated assets"| Cloudinary
```

### Beginner-Friendly Component Breakdown
- **Vercel Hobby:** Serves the compiled React/Vite HTML, CSS, JS chunks, and editorial Stitch photographs, and forwards `/api/v1/*` requests to Render so the browser sees everything on **one origin**.
- **Render Free Web Service:** Runs our Express API (`backend/src/server.js`) for authentication, wardrobe/outfit CRUD, validation, and signed URL generation.
- **Neon Free PostgreSQL:** Stores users, sessions, clothing items, tags, outfits, and the `media_cleanup_queue` in a separate `production` project/branch.
- **Cloudinary Free:** Stores private (`type: 'authenticated'`) garment photos and serves them via short-lived signed URLs.
- **GitHub Actions:** Wakes up once daily to run `npm run worker:cleanup -- --once` so any failed Cloudinary deletes from replaced/deleted garments are retried cleanly.

---

## 2. Same-Origin Vercel Reverse Proxy & Compatibility

- **Axios Client Compatibility:** `frontend/src/services/apiClient.js` reads `import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1'`. Setting `VITE_API_BASE_URL=/api/v1` produces valid relative `/api/v1/...` requests on the Vercel origin.
- **Routing Order (`deploy/templates/vercel.json.example`):** `/api/v1/:path*` is listed **before** the `/(.*)` -> `/index.html` SPA fallback so API calls are never swallowed by React Router HTML.
- **Header & Cookie Preservation:** Vercel's `Cache-Control: no-store, no-cache, must-revalidate` header on `/api/v1/(.*)` prevents edge caching of private user responses. `Set-Cookie` headers (`access_token`, `refresh_token`, `csrf_token`) are issued on the browser-facing Vercel origin (`SameSite=Lax`, `Secure=true` in production).
- **Pending Live Verification (5 MB Upload Limit):** Vercel Serverless/Edge Functions have a hard **4.5 MB** body cap, whereas `MAX_IMAGE_SIZE_MB=5` (+ multipart boundary overhead = ~5.1 MB). Whether Vercel **External Rewrites** enforce that 4.5 MB cap or pass 5 MB multipart uploads through to Render **must be tested live in Phase 10.5/10.7**. Do not silently lower `MAX_IMAGE_SIZE_MB` beforehand.

---

## 3. Authentication, CSRF & Multi-Hop `trust proxy` Analysis

- **Cookies & CSRF:** With `COOKIE_SAMESITE=lax` on the same Vercel origin, `HttpOnly` auth cookies (`access_token` at `/api/v1`, `refresh_token` at `/api/v1/auth`) and JS-readable `csrf_token` (`/`) work without third-party cookie blocking. `ALLOWED_ORIGINS` on Render must be set to the exact Vercel origin (`https://<your-app>.vercel.app`).
- **Two-Hop `trust proxy` Finding:** Under `Browser -> Vercel Edge -> Render LB -> Express`, there are **2** reverse proxies in front of Express. Currently `backend/src/app.js` sets `app.set('trust proxy', 1)` in production, which means `req.ip` would resolve to **Vercel's edge IP** instead of the client IP (affecting rate limiting). Before Phase 10.4 go-live, make proxy hop count configurable (e.g. `TRUST_PROXY_HOPS=2` for Vercel + Render).
- **Render Cold Starts:** Render Free spins down after 15 min idle (~1 min cold start). Axios `timeout: 15000` (15s) may time out on the very first cold-start login/request after idle; users can retry once Render wakes, or `apiClient` timeout/UX can be tuned in Phase 10.4 if needed (do not use artificial keep-alive pings to bypass Render's free-tier policy).

---

## 4. Neon Isolation & Region Pairing

- **3 Isolated Databases:** `development`, `test` (`TEST_DATABASE_URL`), and `production` (separate Neon project or dedicated production branch—never run tests against production).
- **Latency Pairing:** Production Neon project `stylevault-production` is provisioned in **Singapore (`ap-southeast-1`)**; pair Render Free in **Singapore** (`region: singapore`) for minimal database latency.
- **Cloudinary Isolation:** Shared Cloudinary Free product environment isolated via `CLOUDINARY_ASSET_PREFIX=stylevault/production` and server-side `assertValidDeletionNamespace`. See [PRODUCTION_DATABASE_SETUP.md](PRODUCTION_DATABASE_SETUP.md).
